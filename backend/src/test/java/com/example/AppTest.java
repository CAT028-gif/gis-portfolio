package com.example;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AppTest {

    @Test
    void healthCheckReturnsOk() {
        var app = new App();
        var result = app.healthCheck();
        assertEquals("ok", result.get("status"));
        assertEquals("map-backend", result.get("service"));
    }
}