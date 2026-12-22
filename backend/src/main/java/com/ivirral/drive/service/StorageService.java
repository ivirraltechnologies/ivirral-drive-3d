package com.ivirral.drive.service;

import com.ivirral.drive.dto.ApiDtos.FileUploadResponse;
import com.ivirral.drive.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;

@Service
public class StorageService {

    private static final Set<String> IMAGE_EXTS = Set.of(".jpg", ".jpeg", ".png", ".webp");
    private static final Set<String> MODEL_EXTS = Set.of(".glb", ".gltf");

    private final Path localRoot;
    private final String publicBaseUrl;
    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;
    private final String folder;
    private final RestClient restClient = RestClient.create();

    public StorageService(
            @Value("${app.storage.local-dir}") String localDir,
            @Value("${app.storage.public-base-url}") String publicBaseUrl,
            @Value("${app.storage.cloudinary.cloud-name:}") String cloudName,
            @Value("${app.storage.cloudinary.api-key:}") String apiKey,
            @Value("${app.storage.cloudinary.api-secret:}") String apiSecret,
            @Value("${app.storage.cloudinary.folder:ivirral-drive}") String folder) {
        this.localRoot = Paths.get(localDir).toAbsolutePath().normalize();
        this.publicBaseUrl = publicBaseUrl.replaceAll("/+$", "");
        this.cloudName = cloudName;
        this.apiKey = apiKey;
        this.apiSecret = apiSecret;
        this.folder = folder;
    }

    public boolean isCloudinaryConfigured() {
        return hasText(cloudName) && hasText(apiKey) && hasText(apiSecret);
    }

    public FileUploadResponse storeImage(MultipartFile file) {
        return store(file, IMAGE_EXTS, "images", "image");
    }

    public FileUploadResponse storeModel3d(MultipartFile file) {
        return store(file, MODEL_EXTS, "models", "raw");
    }

    private FileUploadResponse store(MultipartFile file, Set<String> allowedExts, String subDir, String resourceType) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "EMPTY_FILE", "Please select a non-empty file to upload.");
        }
        String original = Objects.requireNonNullElse(file.getOriginalFilename(), "asset");
        String ext = extensionOf(original);
        if (!allowedExts.contains(ext)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_FILE_TYPE",
                "Unsupported file type " + ext + ". Allowed: " + allowedExts);
        }

        if (isCloudinaryConfigured()) {
            try {
                String url = uploadToCloudinary(file, subDir, resourceType, ext);
                return new FileUploadResponse(url, "CLOUDINARY", original, file.getSize());
            } catch (Exception ex) {
                throw new ApiException(HttpStatus.BAD_GATEWAY, "CLOUDINARY_UPLOAD_FAILED",
                    "Cloudinary upload failed: " + ex.getMessage());
            }
        }

        // Clean local filesystem fallback under /uploads/{subDir}/{uuid}{ext}
        try {
            Path targetDir = localRoot.resolve(subDir).normalize();
            Files.createDirectories(targetDir);
            String safeName = UUID.randomUUID() + ext;
            Path target = targetDir.resolve(safeName).normalize();
            if (!target.startsWith(targetDir)) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_PATH", "Invalid target path.");
            }
            file.transferTo(target);
            String url = "/uploads/" + subDir + "/" + safeName;
            return new FileUploadResponse(url, "LOCAL_DISK", original, file.getSize());
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "STORAGE_WRITE_FAILED",
                "Could not store uploaded file: " + ex.getMessage());
        }
    }

    @SuppressWarnings("unchecked")
    private String uploadToCloudinary(MultipartFile file, String subDir, String resourceType, String ext) throws Exception {
        long timestamp = Instant.now().getEpochSecond();
        String targetFolder = folder + "/" + subDir;
        String publicId = UUID.randomUUID().toString();
        String toSign = "folder=" + targetFolder + "&public_id=" + publicId + "&timestamp=" + timestamp + apiSecret;
        String signature = sha1Hex(toSign);

        byte[] bytes = file.getBytes();
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", new ByteArrayResource(bytes) {
            @Override
            public String getFilename() {
                return publicId + ext;
            }
        });
        body.add("api_key", apiKey);
        body.add("timestamp", String.valueOf(timestamp));
        body.add("folder", targetFolder);
        body.add("public_id", publicId);
        body.add("signature", signature);

        String endpoint = "https://api.cloudinary.com/v1_1/" + cloudName + "/" + resourceType + "/upload";
        Map<String, Object> resp = restClient.post()
            .uri(endpoint)
            .contentType(MediaType.MULTIPART_FORM_DATA)
            .body(body)
            .retrieve()
            .body(Map.class);
        if (resp == null || resp.get("secure_url") == null) {
            throw new IllegalStateException("Missing secure_url in Cloudinary response");
        }
        return resp.get("secure_url").toString();
    }

    private String extensionOf(String filename) {
        int idx = filename.lastIndexOf('.');
        if (idx < 0) return "";
        return filename.substring(idx).toLowerCase(Locale.ROOT);
    }

    private String sha1Hex(String input) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-1");
        byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : digest) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    public String getPublicBaseUrl() {
        return publicBaseUrl;
    }
}
