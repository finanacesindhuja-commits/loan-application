import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.PrivateKey;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class ApkSignTool {
    public static void main(String[] args) throws Exception {
        if (args.length < 6) {
            System.err.println("Usage: ApkSignTool <inputApk> <outputApk> <keystorePath> <storePass> <keyAlias> <keyPass>");
            System.exit(1);
        }

        File inputApk = new File(args[0]);
        File outputApk = new File(args[1]);
        File keystoreFile = new File(args[2]);
        char[] storePass = args[3].toCharArray();
        String alias = args[4];
        char[] keyPass = args[5].toCharArray();

        KeyStore ks = KeyStore.getInstance(KeyStore.getDefaultType());
        try (FileInputStream fis = new FileInputStream(keystoreFile)) {
            ks.load(fis, storePass);
        }

        PrivateKey privateKey = (PrivateKey) ks.getKey(alias, keyPass);
        if (privateKey == null) {
            throw new IllegalStateException("Key alias not found: " + alias);
        }

        Certificate[] chain = ks.getCertificateChain(alias);
        List<X509Certificate> certs = new ArrayList<>();
        for (Certificate c : chain) {
            certs.add((X509Certificate) c);
        }

        ApkSigner.SignerConfig signerConfig =
            new ApkSigner.SignerConfig.Builder("CERT", privateKey, certs).build();

        ApkSigner signer = new ApkSigner.Builder(Collections.singletonList(signerConfig))
            .setInputApk(inputApk)
            .setOutputApk(outputApk)
            .setMinSdkVersion(21)
            .setV1SigningEnabled(true)
            .setV2SigningEnabled(true)
            .setV3SigningEnabled(true)
            .setOtherSignersSignaturesPreserved(false)
            .build();

        signer.sign();

        ApkVerifier verifier = new ApkVerifier.Builder(outputApk)
            .setMinCheckedPlatformVersion(24)
            .build();
        ApkVerifier.Result result = verifier.verify();

        if (!result.isVerified()) {
            throw new IllegalStateException("APK verification failed: " + result.getAllErrors());
        }

        byte[] sha256 = MessageDigest.getInstance("SHA-256")
            .digest(result.getSignerCertificates().get(0).getEncoded());
        StringBuilder hex = new StringBuilder();
        for (byte b : sha256) {
            hex.append(String.format("%02x", b));
        }

        System.out.println("VERIFIED=" + result.isVerified());
        System.out.println("V1=" + result.isVerifiedUsingV1Scheme());
        System.out.println("V2=" + result.isVerifiedUsingV2Scheme());
        System.out.println("V3=" + result.isVerifiedUsingV3Scheme());
        System.out.println("CERT_SHA256=" + hex);
        System.out.println("SIGNERS_COUNT=" + result.getSignerCertificates().size());
    }
}
