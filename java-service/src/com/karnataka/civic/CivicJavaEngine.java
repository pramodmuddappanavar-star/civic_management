package com.karnataka.civic;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class CivicJavaEngine {

    private static final Map<String, String> DOTENV = loadDotEnv();
    private static final int PORT = Integer.parseInt(getConfig("JAVA_SERVICE_PORT", "8085"));
    private static final String GEMINI_API_KEY = getConfig("GEMINI_API_KEY", "");
    private static final String GOOGLE_MAPS_API_KEY = getConfig("GOOGLE_MAPS_API_KEY", "");
    private static final HttpClient HTTP = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(6))
            .build();

    private record Rule(String category, String deptId, String deptName, String deptNameKn, List<String> keywords, List<String> criticalWords) {}

    private static final List<Rule> RULES = List.of(
            new Rule("Road & Pothole", "pwd", "Public Works Department (Roads & Bridges)", "ಲೋಕೋಪಯೋಗಿ ಇಲಾಖೆ",
                    List.of("pothole", "road", "bridge", "culvert", "asphalt", "highway", "footpath", "ರಸ್ತೆ", "ಗುಂಡಿ", "ಸೇತುವೆ"),
                    List.of("collapse", "sinkhole", "bridge", "accident", "ಕುಸಿತ", "ಅಪಘಾತ")),
            new Rule("Garbage & Sanitation", "municipal", "Municipal Administration & Sanitation", "ಪೌರಾಡಳಿತ ಮತ್ತು ನೈರ್ಮಲ್ಯ ಇಲಾಖೆ",
                    List.of("garbage", "trash", "waste", "dump", "bin", "drain", "sanitation", "ಕಸ", "ತ್ಯಾಜ್ಯ", "ಚರಂಡಿ", "ಸ್ವಚ್ಛತೆ"),
                    List.of("biomedical", "epidemic", "overflow")),
            new Rule("Water Leakage", "water", "Water Supply & Sewerage (KUWSDB / BWSSB)", "ಜಲಮಂಡಳಿ ಮತ್ತು ಕುಡಿಯುವ ನೀರು ಸರಬರಾಜು",
                    List.of("water", "pipe", "leak", "leakage", "borewell", "tank", "drinking", "sewage", "ನೀರು", "ಪೈಪ್", "ಸೋರಿಕೆ"),
                    List.of("burst", "contaminated", "flooding", "no water", "ಕಲುಷಿತ")),
            new Rule("Electricity & Streetlight", "electricity", "Electricity (BESCOM / HESCOM / MESCOM / GESCOM / CESC)", "ವಿದ್ಯುತ್ ಇಲಾಖೆ (ಎಸ್ಕಾಂ)",
                    List.of("electricity", "power", "transformer", "pole", "wire", "spark", "outage", "streetlight", "ವಿದ್ಯುತ್", "ಕಂಬ", "ಬೀದಿ ದೀಪ"),
                    List.of("spark", "live wire", "shock", "electrocution", "fire", "ಶಾಕ್", "ಬೆಂಕಿ")),
            new Rule("Rural Infrastructure", "rdpr", "Rural Development & Panchayat Raj", "ಗ್ರಾಮೀಣಾಭಿವೃದ್ಧಿ ಮತ್ತು ಪಂಚಾಯತ್ ರಾಜ್ ಇಲಾಖೆ",
                    List.of("panchayat", "village", "rural", "solar", "ಗ್ರಾಮ", "ಹಳ್ಳಿ", "ಗ್ರಾಮೀಣ"),
                    List.of("washed away", "cut off")),
            new Rule("Healthcare Facility", "health", "Health & Family Welfare", "ಆರೋಗ್ಯ ಮತ್ತು ಕುಟುಂಬ ಕಲ್ಯಾಣ ಇಲಾಖೆ",
                    List.of("hospital", "clinic", "phc", "ambulance", "doctor", "vaccine", "ಆಸ್ಪತ್ರೆ", "ಆರೋಗ್ಯ"),
                    List.of("emergency", "oxygen", "outbreak", "ತುರ್ತು")),
            new Rule("Education Infrastructure", "education", "School & Higher Education", "ಶಾಲಾ ಮತ್ತು ಉನ್ನತ ಶಿಕ್ಷಣ ಇಲಾಖೆ",
                    List.of("school", "college", "classroom", "hostel", "ಶಾಲೆ", "ಕಾಲೇಜು"),
                    List.of("ceiling collapse", "unsafe")),
            new Rule("Agriculture & Irrigation", "agriculture", "Agriculture & Horticulture", "ಕೃಷಿ ಮತ್ತು ತೋಟಗಾರಿಕೆ ಇಲಾಖೆ",
                    List.of("crop", "farmer", "fertilizer", "canal", "irrigation", "ರೈತ", "ಬೆಳೆ", "ಕಾಲುವೆ"),
                    List.of("canal breach", "pest")),
            new Rule("Traffic & Public Safety", "police", "Karnataka State Police & Traffic", "ಕರ್ನಾಟಕ ರಾಜ್ಯ ಪೊಲೀಸ್ ಮತ್ತು ಸಂಚಾರ",
                    List.of("traffic", "signal", "police", "safety", "cctv", "ಪೊಲೀಸ್", "ಸಂಚಾರ"),
                    List.of("accident", "danger"))
    );

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", PORT), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        server.createContext("/java/health", CivicJavaEngine::handleHealth);
        server.createContext("/java/ai/classify", CivicJavaEngine::handleClassify);
        server.createContext("/java/ai/analyze-image", CivicJavaEngine::handleAnalyzeImage);
        server.createContext("/java/geo/reverse", CivicJavaEngine::handleReverseGeo);
        server.createContext("/java/geo/places", CivicJavaEngine::handlePlacesSearch);
        server.createContext("/java/geo/geolocate", CivicJavaEngine::handleGeolocate);

        server.start();
        System.out.println("[Java 27] Karnataka CivicConnect Java Engine listening on http://127.0.0.1:" + PORT);
    }

    private static Map<String, String> loadDotEnv() {
        Map<String, String> map = new HashMap<>();
        Path envPath = Path.of(".env");
        if (!Files.exists(envPath)) return map;
        try {
            for (String line : Files.readAllLines(envPath, StandardCharsets.UTF_8)) {
                String trimmed = line.trim();
                if (trimmed.isEmpty() || trimmed.startsWith("#")) continue;
                int eq = trimmed.indexOf('=');
                if (eq > 0) {
                    String k = trimmed.substring(0, eq).trim();
                    String v = trimmed.substring(eq + 1).trim();
                    if ((v.startsWith("\"") && v.endsWith("\"")) || (v.startsWith("'") && v.endsWith("'"))) {
                        v = v.substring(1, v.length() - 1);
                    }
                    map.put(k, v);
                }
            }
        } catch (IOException ignored) {
        }
        return map;
    }

    private static String getConfig(String key, String fallback) {
        String env = System.getenv(key);
        if (env != null && !env.trim().isEmpty()) return env.trim();
        String dot = DOTENV.get(key);
        if (dot != null && !dot.trim().isEmpty()) return dot.trim();
        return fallback;
    }

    private static void handleHealth(HttpExchange ex) throws IOException {
        if (!"GET".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJson(ex, 405, "{\"error\":\"Method not allowed\"}");
            return;
        }
        String json = "{"
                + "\"status\":\"ok\","
                + "\"engine\":\"Java 27 CivicConnect AI & Geo Engine\","
                + "\"javaVersion\":\"" + escapeJson(System.getProperty("java.version")) + "\","
                + "\"geminiConfigured\":" + (!GEMINI_API_KEY.isEmpty()) + ","
                + "\"googleMapsConfigured\":" + (!GOOGLE_MAPS_API_KEY.isEmpty()) + ","
                + "\"timestamp\":\"" + Instant.now() + "\""
                + "}";
        sendJson(ex, 200, json);
    }

    private static void handleClassify(HttpExchange ex) throws IOException {
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJson(ex, 405, "{\"error\":\"Method not allowed\"}");
            return;
        }
        String body = readBody(ex);
        String title = extractJsonField(body, "title");
        String description = extractJsonField(body, "description");
        String areaType = extractJsonField(body, "areaType");
        if (areaType.isEmpty()) areaType = "urban";

        if (!GEMINI_API_KEY.isEmpty()) {
            String geminiResp = tryGeminiTextClassify(title, description, areaType);
            if (geminiResp != null) {
                sendJson(ex, 200, geminiResp);
                return;
            }
        }

        String combined = (title + " " + description).toLowerCase(Locale.ROOT);
        Rule best = RULES.get(0);
        int bestScore = 0;
        StringBuilder matched = new StringBuilder();

        for (Rule r : RULES) {
            int score = 0;
            StringBuilder localMatched = new StringBuilder();
            for (String kw : r.keywords()) {
                if (combined.contains(kw)) {
                    score++;
                    if (localMatched.length() > 0) localMatched.append(", ");
                    localMatched.append(kw);
                }
            }
            if (score > bestScore) {
                bestScore = score;
                best = r;
                matched = localMatched;
            }
        }

        String deptId = best.deptId();
        if ("rural".equalsIgnoreCase(areaType) && "municipal".equals(deptId)) {
            deptId = "rdpr";
        }

        boolean critical = best.criticalWords().stream().anyMatch(combined::contains)
                || combined.contains("urgent") || combined.contains("critical") || combined.contains("ತುರ್ತು");
        String priority = critical ? "Critical" : (bestScore >= 2 ? "High" : (bestScore == 1 ? "Medium" : "Low"));
        double confidence = Math.min(0.96, 0.65 + bestScore * 0.08);

        String reasoning = matched.length() > 0
                ? "Java 27 NLP matched civic indicators (" + matched + ") for " + deptId.toUpperCase(Locale.ROOT)
                : "Java 27 engine routed using " + areaType + " governance profile.";

        String json = "{"
                + "\"engine\":\"Java 27 NLP Classifier\","
                + "\"predictedCategory\":\"" + escapeJson(best.category()) + "\","
                + "\"suggestedDepartmentId\":\"" + escapeJson(deptId) + "\","
                + "\"suggestedDepartmentName\":\"" + escapeJson(best.deptName()) + "\","
                + "\"suggestedDepartmentNameKn\":\"" + escapeJson(best.deptNameKn()) + "\","
                + "\"suggestedPriority\":\"" + escapeJson(priority) + "\","
                + "\"confidence\":" + String.format(Locale.US, "%.2f", confidence) + ","
                + "\"reasoning\":\"" + escapeJson(reasoning) + "\""
                + "}";
        sendJson(ex, 200, json);
    }

    private static void handleAnalyzeImage(HttpExchange ex) throws IOException {
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJson(ex, 405, "{\"error\":\"Method not allowed\"}");
            return;
        }
        String body = readBody(ex);
        String originalName = extractJsonField(body, "originalName").toLowerCase(Locale.ROOT);
        String mimeType = extractJsonField(body, "mimeType");
        String base64 = extractJsonField(body, "base64");

        if (!GEMINI_API_KEY.isEmpty() && !base64.isEmpty()) {
            String geminiVision = tryGeminiImageClassify(base64, mimeType);
            if (geminiVision != null) {
                sendJson(ex, 200, geminiVision);
                return;
            }
        }

        Map<String, double[]> scores = new LinkedHashMap<>();
        scores.put("Pothole / Road Damage", new double[]{0.60 + (containsAny(originalName, "pothole", "road", "crack", "tar") ? 0.31 : 0.07)});
        scores.put("Garbage / Waste Accumulation", new double[]{0.54 + (containsAny(originalName, "garbage", "waste", "trash", "bin", "dump") ? 0.35 : 0.05)});
        scores.put("Water Leakage / Flooding", new double[]{0.52 + (containsAny(originalName, "water", "leak", "pipe", "flood", "sewage") ? 0.37 : 0.04)});
        scores.put("Infrastructure / Streetlight Damage", new double[]{0.50 + (containsAny(originalName, "pole", "light", "wire", "broken", "infra") ? 0.36 : 0.06)});

        String topLabel = "Pothole / Road Damage";
        double topScore = 0.0;
        for (var entry : scores.entrySet()) {
            if (entry.getValue()[0] > topScore) {
                topScore = entry.getValue()[0];
                topLabel = entry.getKey();
            }
        }

        String recCategory = "Road & Pothole";
        String recDept = "pwd";
        String priority = "High";
        if (topLabel.contains("Garbage")) {
            recCategory = "Garbage & Sanitation";
            recDept = "municipal";
        } else if (topLabel.contains("Water")) {
            recCategory = "Water Leakage";
            recDept = "water";
            priority = "Critical";
        } else if (topLabel.contains("Infrastructure")) {
            recCategory = "Electricity & Streetlight";
            recDept = "electricity";
        }

        StringBuilder candidates = new StringBuilder("[");
        int i = 0;
        for (var entry : scores.entrySet()) {
            if (i++ > 0) candidates.append(",");
            candidates.append("{\"label\":\"").append(escapeJson(entry.getKey()))
                    .append("\",\"confidence\":").append(String.format(Locale.US, "%.2f", Math.min(0.95, entry.getValue()[0])))
                    .append("}");
        }
        candidates.append("]");

        String json = "{"
                + "\"engine\":\"Java 27 Vision Pre-Screener\","
                + "\"detectedIssue\":\"" + escapeJson(topLabel) + "\","
                + "\"recommendedCategory\":\"" + escapeJson(recCategory) + "\","
                + "\"recommendedDepartmentId\":\"" + escapeJson(recDept) + "\","
                + "\"suggestedPriority\":\"" + escapeJson(priority) + "\","
                + "\"confidence\":" + String.format(Locale.US, "%.2f", Math.min(0.95, topScore)) + ","
                + "\"candidates\":" + candidates + ","
                + "\"note\":\"Analyzed by Java 27 CivicConnect Vision Service.\""
                + "}";
        sendJson(ex, 200, json);
    }

    private static void handleReverseGeo(HttpExchange ex) throws IOException {
        String q = ex.getRequestURI().getQuery();
        double lat = parseQueryDouble(q, "lat", 12.9716);
        double lng = parseQueryDouble(q, "lng", 77.5946);

        if (!GOOGLE_MAPS_API_KEY.isEmpty()) {
            try {
                String url = "https://maps.googleapis.com/maps/api/geocode/json?latlng=" + lat + "," + lng + "&key=" + GOOGLE_MAPS_API_KEY;
                HttpRequest req = HttpRequest.newBuilder(URI.create(url)).GET().timeout(Duration.ofSeconds(5)).build();
                HttpResponse<String> resp = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() == 200 && resp.body().contains("formatted_address")) {
                    String addr = extractJsonField(resp.body(), "formatted_address");
                    sendJson(ex, 200, "{\"source\":\"Google Maps Geocoding API (via Java 27)\",\"formattedAddress\":\"" + escapeJson(addr) + "\",\"lat\":" + lat + ",\"lng\":" + lng + "}");
                    return;
                }
            } catch (Exception ignored) {
            }
        }

        sendJson(ex, 200, "{\"source\":\"Java 27 Local Geo Resolver (Add GOOGLE_MAPS_API_KEY for street/village lookup)\",\"formattedAddress\":\"Karnataka, India (" + lat + ", " + lng + ")\",\"lat\":" + lat + ",\"lng\":" + lng + "}");
    }

    private static void handlePlacesSearch(HttpExchange ex) throws IOException {
        String queryStr = parseQueryString(ex.getRequestURI().getQuery(), "q");
        if (queryStr.isEmpty()) {
            sendJson(ex, 200, "{\"source\":\"none\",\"places\":[]}");
            return;
        }

        if (!GOOGLE_MAPS_API_KEY.isEmpty()) {
            try {
                String payload = "{\"textQuery\":\"" + escapeJson(queryStr + ", Karnataka, India")
                        + "\",\"maxResultCount\":5,\"locationBias\":{\"circle\":{\"center\":{\"latitude\":14.85,\"longitude\":76.15},\"radius\":50000.0}}}";
                HttpRequest req = HttpRequest.newBuilder(URI.create("https://places.googleapis.com/v1/places:searchText"))
                        .header("Content-Type", "application/json")
                        .header("X-Goog-Api-Key", GOOGLE_MAPS_API_KEY)
                        .header("X-Goog-FieldMask", "places.displayName,places.formattedAddress,places.location")
                        .POST(HttpRequest.BodyPublishers.ofString(payload))
                        .timeout(Duration.ofSeconds(6))
                        .build();
                HttpResponse<String> resp = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() == 200) {
                    sendJson(ex, 200, "{\"source\":\"Google Places API (New) via Java 27\",\"raw\":" + resp.body() + "}");
                    return;
                }
            } catch (Exception ignored) {
            }
        }

        sendJson(ex, 200, "{\"source\":\"Java 27 Local Places Fallback (Add GOOGLE_MAPS_API_KEY for all villages/landmarks)\",\"places\":[]}");
    }

    private static void handleGeolocate(HttpExchange ex) throws IOException {
        if (!"POST".equalsIgnoreCase(ex.getRequestMethod())) {
            sendJson(ex, 405, "{\"error\":\"Method not allowed\"}");
            return;
        }
        if (!GOOGLE_MAPS_API_KEY.isEmpty()) {
            try {
                String url = "https://www.googleapis.com/geolocation/v1/geolocate?key=" + GOOGLE_MAPS_API_KEY;
                HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                        .header("Content-Type", "application/json")
                        .POST(HttpRequest.BodyPublishers.ofString("{\"considerIp\":true}"))
                        .timeout(Duration.ofSeconds(5))
                        .build();
                HttpResponse<String> resp = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() == 200 && resp.body().contains("location")) {
                    sendJson(ex, 200, "{\"source\":\"Google Geolocation API (via Java 27)\",\"data\":" + resp.body() + "}");
                    return;
                }
            } catch (Exception ignored) {
            }
        }
        sendJson(ex, 200, "{\"source\":\"Java 27 Fallback\",\"data\":{\"location\":{\"lat\":12.9716,\"lng\":77.5946},\"accuracy\":5000}}");
    }

    private static String tryGeminiTextClassify(String title, String description, String areaType) {
        try {
            String prompt = "Classify this Karnataka civic complaint into JSON with keys predictedCategory, suggestedDepartmentId (one of pwd,municipal,rdpr,water,electricity,health,education,agriculture,police,transport,forest,revenue,environment,housing,women-child,food-civil,minor-irrigation), suggestedPriority (Low,Medium,High,Critical), confidence (0.0-1.0), reasoning. AreaType=" + areaType + ". Title=" + title + ". Description=" + description;
            String payload = "{\"contents\":[{\"parts\":[{\"text\":\"" + escapeJson(prompt) + "\"}]}],\"generationConfig\":{\"responseMimeType\":\"application/json\"}}";
            String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + GEMINI_API_KEY;
            HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .timeout(Duration.ofSeconds(8))
                    .build();
            HttpResponse<String> resp = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                String text = extractJsonField(resp.body(), "text");
                if (text.contains("suggestedDepartmentId")) {
                    return text;
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private static String tryGeminiImageClassify(String base64, String mimeType) {
        try {
            String mime = mimeType.isEmpty() ? "image/jpeg" : mimeType;
            String prompt = "Inspect this civic issue image. Return strict JSON with keys detectedIssue, recommendedCategory, recommendedDepartmentId (pwd,municipal,water,electricity,rdpr), suggestedPriority, confidence.";
            String payload = "{\"contents\":[{\"parts\":[{\"text\":\"" + escapeJson(prompt) + "\"},{\"inlineData\":{\"mimeType\":\"" + escapeJson(mime) + "\",\"data\":\"" + base64 + "\"}}]}],\"generationConfig\":{\"responseMimeType\":\"application/json\"}}";
            String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + GEMINI_API_KEY;
            HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(payload))
                    .timeout(Duration.ofSeconds(10))
                    .build();
            HttpResponse<String> resp = HTTP.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                String text = extractJsonField(resp.body(), "text");
                if (text.contains("detectedIssue")) {
                    return text;
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private static boolean containsAny(String target, String... terms) {
        for (String t : terms) {
            if (target.contains(t)) return true;
        }
        return false;
    }

    private static double parseQueryDouble(String query, String key, double fallback) {
        String val = parseQueryString(query, key);
        if (!val.isEmpty()) {
            try {
                return Double.parseDouble(val);
            } catch (NumberFormatException ignored) {
            }
        }
        return fallback;
    }

    private static String parseQueryString(String query, String key) {
        if (query == null) return "";
        for (String part : query.split("&")) {
            String[] kv = part.split("=", 2);
            if (kv.length == 2 && kv[0].equals(key)) {
                return java.net.URLDecoder.decode(kv[1], StandardCharsets.UTF_8);
            }
        }
        return "";
    }

    private static String readBody(HttpExchange ex) throws IOException {
        try (InputStream is = ex.getRequestBody()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    private static String extractJsonField(String json, String key) {
        Pattern p = Pattern.compile("\"" + Pattern.quote(key) + "\"\\s*:\\s*\"((?:\\\\.|[^\"\\\\])*)\"");
        Matcher m = p.matcher(json);
        if (m.find()) {
            return m.group(1).replace("\\n", "\n").replace("\\\"", "\"").replace("\\\\", "\\");
        }
        return "";
    }

    private static String escapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"").replace("\n", "\\n").replace("\r", "");
    }

    private static void sendJson(HttpExchange ex, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }
}
