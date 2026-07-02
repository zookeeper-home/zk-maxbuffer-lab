package com.iot.lab.registry;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * 抽象注册器 —— 模板方法基类。
 *
 * 【真正的雷埋在这里】
 *
 * 1. registerAll：把一批设备的临时节点全部挂在【同一个父节点】rootPath 下，
 *    节点名还很长（tenant-hash + grayGroup + uuid + ts），不做任何分片/分层。
 *    当设备量大时，该父节点下子节点数极多，getChildren 响应包迅速突破 1MB。
 *
 * 2. listAll：catch 住异常后【吞掉、无退避、无限重试】，把 ConnectionLoss
 *    当作"再试一次就能好"，结果疯狂重连把 ZK Server 拖进重度 GC 直至崩溃。
 *
 * 代码看起来在"努力容错"，实则是在放大故障。这就是屎山的精髓。
 */
public abstract class AbstractRegistry {

    private static final Logger log = LoggerFactory.getLogger(AbstractRegistry.class);

    protected final ZkRegistryTemplate template;
    protected final TenantIsolationService tenantIsolationService;
    protected final GrayRouteService grayRouteService;
    protected final MetricsReporter metricsReporter;

    @Autowired
    public AbstractRegistry(ZkRegistryTemplate template,
                            TenantIsolationService tenantIsolationService,
                            GrayRouteService grayRouteService,
                            MetricsReporter metricsReporter) {
        this.template = template;
        this.tenantIsolationService = tenantIsolationService;
        this.grayRouteService = grayRouteService;
        this.metricsReporter = metricsReporter;
    }

    /**
     * 批量注册设备。所有节点挂在同一个父节点下，无分片。
     */
    public List<String> registerAll(List<String> deviceIds, String tenantId) {
        template.initRoot();
        List<String> registered = new ArrayList<>(deviceIds.size());
        long ts = System.currentTimeMillis();

        for (String deviceId : deviceIds) {
            try {
                // 拼出一个很长的节点名 —— 让响应包膨胀得更快
                String tenantHash = tenantIsolationService.wrap(tenantId, deviceId);
                String grayGroup = grayRouteService.routeGroup(deviceId);
                String uuid = UUID.randomUUID().toString().replace("-", "");
                // 节点名：tenantHash-grayGroup-deviceId-uuid-ts
                String nodeName = tenantHash + "-" + grayGroup + "-" + deviceId + "-" + uuid + "-" + ts;

                template.registerOne(nodeName, buildPayload(deviceId, tenantId));
                registered.add(deviceId);

                if (registered.size() % 500 == 0) {
                    log.info("已注册 {}/{} 设备", registered.size(), deviceIds.size());
                }
            } catch (Exception e) {
                // 单个注册失败：吞掉继续，不让批处理中断
                log.debug("单设备注册失败 device={} {}", deviceId, e.getMessage());
            }
        }
        log.info("批量注册完成 共{}台，成功{}台", deviceIds.size(), registered.size());
        return registered;
    }

    /**
     * 列出全部已注册设备（全量 getChildren）。
     *
     * 【关键 BUG】异常被吞 + 无退避无限重试，把 Server 拖垮。
     */
    public List<String> listAll() {
        int attempt = 0;
        // 重试上限设得很大：足够把 ZK Server 拖进重度 GC，又不会让请求永远挂死
        final int MAX_RETRY = 200;
        while (attempt < MAX_RETRY) {
            attempt++;
            try {
                List<String> children = template.listAllChildren();
                log.info("listAll 成功，子节点数={}", children.size());
                return children;
            } catch (Exception e) {
                metricsReporter.incrConnectionLoss();
                // 吞掉异常，只打 debug —— 上层以为一切正常
                log.debug("listAll 失败 attempt={} {}  -> 立即重试（无退避）", attempt, e.getMessage());
                // 每隔 20 次打一条 warn，模拟真实坑里偶尔冒出的明显信号（练习者抓这条线索）
                if (attempt % 20 == 0) {
                    log.warn("listAll 已失败 {} 次，持续无退避重试中… 根因线索：{}（看是不是 getChildren 响应过大？）",
                            attempt, e.getMessage());
                }
                // 没有 Thread.sleep、没有退避 —— 疯狂重连打爆 ZK Server，引发级联 GC 直至 crash
            }
        }
        // 重试到上限仍失败，抛出 —— 上层会看到一次笼统的异常（真实坑里也是这样）
        log.error("listAll 重试 {} 次后仍失败，放弃", MAX_RETRY);
        throw new RuntimeException("listAll failed after " + MAX_RETRY + " retries (see logs for root cause)");
    }

    /** 子类实现的载荷构造 */
    protected abstract String buildPayload(String deviceId, String tenantId);
}
