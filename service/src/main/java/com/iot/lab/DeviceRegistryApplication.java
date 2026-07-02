package com.iot.lab;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * IoT 设备注册中心启动类。
 *
 * 这是一个典型的"长出来的"系统：最初只是个简单设备注册，
 * 后来陆续被塞进了租户隔离、灰度路由、配置热更新、指标上报……
 * 没有人敢重构，只能往上堆。
 *
 * @author 早已离职的那位前辈
 */
@SpringBootApplication
public class DeviceRegistryApplication {
    public static void main(String[] args) {
        SpringApplication.run(DeviceRegistryApplication.class, args);
    }
}
