package com.chronos.util;

import lombok.experimental.UtilityClass;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;

/**
 * Utility class for JSON operations
 */
@UtilityClass
public class JsonUtil {

    private static final ObjectMapper objectMapper = new ObjectMapper();

    public static String toJson(Object object) throws Exception {
        return objectMapper.writeValueAsString(object);
    }

    public static <T> T fromJson(String json, Class<T> clazz) throws Exception {
        return objectMapper.readValue(json, clazz);
    }

    public static Map<String, Object> toMap(String json) throws Exception {
        return objectMapper.readValue(json, Map.class);
    }
}

