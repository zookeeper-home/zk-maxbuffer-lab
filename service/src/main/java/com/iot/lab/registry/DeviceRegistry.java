package com.iot.lab.registry;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * 设备注册器 —— AbstractRegistry 的唯一实现。
 *
 * 本可以不要这层抽象，但屎山就是这样。注意 buildPayload：
 * 它塞了一个挺大的 JSON 载荷，让每个节点占的字节更多，
 * 配合超长的节点名，子节点列表响应包更容易突破 1MB。
 */
@Service
public class DeviceRegistry extends AbstractRegistry {

    @Autowired
    public DeviceRegistry(ZkRegistryTemplate template,
                          TenantIsolationService tenantIsolationService,
                          GrayRouteService grayRouteService,
                          MetricsReporter metricsReporter) {
        super(template, tenantIsolationService, grayRouteService, metricsReporter);
    }

    @Override
    protected String buildPayload(String deviceId, String tenantId) {
        // 故意塞一段不小的载荷
        return "{\"deviceId\":\"" + deviceId + "\","
                + "\"tenantId\":\"" + tenantId + "\","
                + "\"status\":\"ONLINE\","
                + "\"version\":\"1.0.0\","
                + "\"meta\":\"" + "x".repeat(64) + "\"}";
    }
}
