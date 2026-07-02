package com.iot.lab.config;

import org.apache.curator.framework.CuratorFramework;
import org.apache.curator.framework.CuratorFrameworkFactory;
import org.apache.curator.retry.ExponentialBackoffRetry;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * ZK 客户端配置。
 *
 * 这里只负责建 CuratorFramework，看不出业务逻辑，是"基础设施层"。
 * 真正的问题藏在调用它的上层屎山里。
 */
@Configuration
public class ZkConfig {

    @Value("${zk.connect}")
    private String connectString;

    @Value("${zk.sessionTimeoutMs}")
    private int sessionTimeoutMs;

    @Value("${zk.connectionTimeoutMs}")
    private int connectionTimeoutMs;

    @Value("${zk.retryBaseSleepMs}")
    private int baseSleepMs;

    @Value("${zk.retryMaxRetries}")
    private int maxRetries;

    @Bean(destroyMethod = "close")
    public CuratorFramework curatorFramework() {
        CuratorFramework client = CuratorFrameworkFactory.builder()
                .connectString(connectString)
                .sessionTimeoutMs(sessionTimeoutMs)
                .connectionTimeoutMs(connectionTimeoutMs)
                .retryPolicy(new ExponentialBackoffRetry(baseSleepMs, maxRetries))
                .build();
        client.start();
        return client;
    }
}
