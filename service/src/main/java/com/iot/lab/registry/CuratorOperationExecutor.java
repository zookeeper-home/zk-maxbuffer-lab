package com.iot.lab.registry;

import org.apache.curator.framework.CuratorFramework;
import org.apache.zookeeper.CreateMode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.List;

/**
 * Curator 操作执行器 —— 最底层，直接封装 CuratorFramework。
 *
 * 这层看起来很"规范"，有 try-catch、有日志。但它把上层传过来的
 * 全量节点路径原样下发，根本不校验"该不该全挂一个父节点"。
 *
 * 注意 registerEphemeral：node 名很长（由上层拼好的 tenant+gray+uuid+ts），
 * 这是子节点堆积后响应包迅速膨胀的关键之一。
 */
@Component
public class CuratorOperationExecutor {

    private static final Logger log = LoggerFactory.getLogger(CuratorOperationExecutor.class);

    private final CuratorFramework client;

    @Autowired
    public CuratorOperationExecutor(CuratorFramework client) {
        this.client = client;
    }

    /** 确保父节点存在（持久节点） */
    public void ensureParent(String parentPath) {
        try {
            if (client.checkExists().forPath(parentPath) == null) {
                client.create().creatingParentsIfNeeded().forPath(parentPath);
                log.info("创建父节点 path={}", parentPath);
            }
        } catch (Exception e) {
            log.error("ensureParent 失败 path={}", parentPath, e);
            throw new RuntimeException(e);
        }
    }

    /** 创建临时节点 */
    public void registerEphemeral(String fullPath, String payload) {
        try {
            client.create()
                    .withMode(CreateMode.EPHEMERAL)
                    .forPath(fullPath, payload.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            // 注意：这里把异常往上抛，但上层会"吞掉"
            log.error("注册临时节点失败 path={}", fullPath, e);
            throw new RuntimeException(e);
        }
    }

    /**
     * 拉取某父节点下全部子节点。
     *
     * 关键问题：这里是一次性 getChildren 全量拉取。当子节点很多时，
     * 响应包序列化后可能超过 jute.maxbuffer（~1MB），触发
     * "Unreasonable length" / "Packet len is out of range"。
     */
    public List<String> fetchChildren(String parentPath) throws Exception {
        // 原生 getChildren，无分页、无限制
        return client.getChildren().forPath(parentPath);
    }

    /** 当前子节点数 */
    public int countChildren(String parentPath) {
        try {
            return client.getChildren().forPath(parentPath).size();
        } catch (Exception e) {
            log.warn("countChildren 失败 path={} {}", parentPath, e.getMessage());
            return -1;
        }
    }
}
