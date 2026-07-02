package com.iot.lab.registry;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

/**
 * 设备管理器 —— 业务门面。
 *
 * Web 层只和它打交道，看不到底下的层层封装。
 * 它还掺了一些"看起来很重要"的编排逻辑（校验、统计、热更新），
 * 进一步把真正的根因埋深。
 */
@Service
public class DeviceManager {

    private static final Logger log = LoggerFactory.getLogger(DeviceManager.class);

    private final DeviceRegistry deviceRegistry;
    private final ConfigHotReloadService configHotReloadService;

    @Value("${lab.batch.defaultSize}")
    private int defaultBatchSize;

    @Autowired
    public DeviceManager(DeviceRegistry deviceRegistry,
                         ConfigHotReloadService configHotReloadService) {
        this.deviceRegistry = deviceRegistry;
        this.configHotReloadService = configHotReloadService;
    }

    /** 批量注册（默认数量） */
    public int registerDefaultBatch(String tenantId) {
        return registerBatch(defaultBatchSize, tenantId);
    }

    /** 批量注册指定数量 */
    public int registerBatch(int count, String tenantId) {
        // 一堆"前置处理"噪音
        configHotReloadService.reload();
        log.info("开始批量注册 count={} tenant={}", count, tenantId);

        List<String> deviceIds = new ArrayList<>(count);
        for (int i = 0; i < count; i++) {
            deviceIds.add("dev-" + String.format("%06d", i));
        }

        List<String> ok = deviceRegistry.registerAll(deviceIds, tenantId);
        return ok.size();
    }

    /** 查询全部设备列表 */
    public List<String> listAllDevices() {
        return deviceRegistry.listAll();
    }

    /** 当前注册设备数 */
    public int currentDeviceCount() {
        return deviceRegistry.template.currentCount();
    }

    /** 父节点路径（暴露给前端用于诊断展示） */
    public String getRootPath() {
        return deviceRegistry.template.getRootPath();
    }
}
