package com.iot.lab.web;

import com.iot.lab.config.LogBuffer;
import com.iot.lab.registry.DeviceManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 靶场 REST 接口。
 * 前端控制台通过这些接口触发"批量注册""查询列表""查看状态""重启ZK"等动作。
 */
@RestController
@RequestMapping("/api")
@CrossOrigin
public class LabController {

    private static final Logger log = LoggerFactory.getLogger(LabController.class);

    @Autowired
    private DeviceManager deviceManager;

    @Autowired
    private LogBuffer logBuffer;

    @GetMapping("/health")
    public Map<String, Object> health() {
        Map<String, Object> m = new HashMap<>();
        m.put("status", "UP");
        m.put("rootPath", deviceManager.getRootPath());
        return m;
    }

    /** 状态：当前子节点数、根路径、估算响应包大小 */
    @GetMapping("/status")
    public Map<String, Object> status() {
        Map<String, Object> m = new HashMap<>();
        int count = deviceManager.currentDeviceCount();
        m.put("rootPath", deviceManager.getRootPath());
        m.put("childCount", count);
        // 粗略估算：每个子节点名平均 ~80 字节（含分隔与序列化开销），用于逼近 1MB 红线可视化
        long estimatedBytes = count < 0 ? -1 : (long) count * 80L;
        m.put("estimatedResponseBytes", estimatedBytes);
        m.put("maxBufferBytes", 0xfffff); // 默认 jute.maxbuffer ~1MB
        return m;
    }

    /** 批量注册设备 */
    @PostMapping("/devices/register-batch")
    public Map<String, Object> registerBatch(@RequestParam(defaultValue = "5000") int count,
                                             @RequestParam(defaultValue = "tenant-001") String tenantId) {
        long start = System.currentTimeMillis();
        int ok = deviceManager.registerBatch(count, tenantId);
        long cost = System.currentTimeMillis() - start;
        Map<String, Object> m = new HashMap<>();
        m.put("requested", count);
        m.put("registered", ok);
        m.put("costMs", cost);
        return m;
    }

    /** 查询全部设备列表 —— 复现 jute.maxbuffer 超限 */
    @GetMapping("/devices")
    public Map<String, Object> listAll() {
        long start = System.currentTimeMillis();
        List<String> children = deviceManager.listAllDevices();
        long cost = System.currentTimeMillis() - start;
        Map<String, Object> m = new HashMap<>();
        m.put("count", children.size());
        m.put("costMs", cost);
        // 只返回前 50 个名字，避免响应过大
        m.put("sample", children.stream().limit(50).collect(Collectors.toList()));
        return m;
    }

    /** 日志流：since=seq，返回该 seq 之后的日志 */
    @GetMapping("/logs")
    public Map<String, Object> logs(@RequestParam(defaultValue = "0") long since) {
        List<LogBuffer.Entry> entries = logBuffer.drain(since);
        Map<String, Object> m = new HashMap<>();
        m.put("entries", entries);
        m.put("lastSeq", logBuffer.lastSeq());
        return m;
    }
}
