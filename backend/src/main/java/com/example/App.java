package com.example;

import com.google.gson.Gson;
import java.util.Map;

/**
 * Application entry point for the map backend service.
 */
public class App {

    public static void main(String[] args) {
        var app = new App();
        var result = app.healthCheck();
        System.out.println(new Gson().toJson(result));
    }

    public Map<String, Object> healthCheck() {
        return Map.of(
            "status", "ok",
            "service", "map-backend",
            "version", "0.1.0"
        );
    }
}