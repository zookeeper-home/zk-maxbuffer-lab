package com.iot.lab.registry;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * ZK 注册模板 —— 中间层"模板方法"风格封装。
 *
 * 这层的存在纯粹是屎山演化的产物：本来想做个可复用模板，结果
 * 只有一个实现，却硬留了一层抽象，让调用链变深、排查变难。
 *
 * 它把"父节点路径"作为成员写死（来自配置 lab.registry.rootPath），
 * 所有设备节点都用同一个 rootPath —— BUG 的核心落点之一。
 */
@Component
public class ZkRegistryTemplate {

    private static final Logger log = LoggerFactory.getLogger(ZkRegistryTemplate.class);

    @Value("${lab.registry.rootPath}")
    private String rootPath;

    private final CuratorOperationExecutor executor;
    private final ConfigHotReloadService configHotReloadService;

    @Autowired
    public ZkRegistryTemplate(CuratorOperationExecutor executor,
                              ConfigHotReloadService configHotReloadService) {
        this.executor = executor;
        this.configHotReloadService = configHotReloadService;
    }

    public void initRoot() {
        // 这里读了一下"误导性"配置，但没用上 —— 让排查者怀疑配置问题
        String maybeBuffer = configHotReloadService.getMaxBufferConfig();
        if (maybeBuffer != null) {
            log.info("检测到 maxBuffer 配置: {}（实际未生效）", maybeBuffer);
        }
        executor.ensureParent(rootPath);
    }

    public String getRootPath() {
        return rootPath;
    }

    public void registerOne(String nodeName, String payload) {
        String fullPath = rootPath + "/" + nodeName;
        executor.registerEphemeral(fullPath, payload);
    }

    public List<String> listAllChildren() throws Exception {
        // 全量拉取，不分页 —— 关键问题点
        return executor.fetchChildren(rootPath);
    }

    public int currentCount() {
        return executor.countChildren(rootPath);
    }
}
