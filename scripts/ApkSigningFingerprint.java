import com.android.apksig.ApkVerifier;
import java.io.File;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.util.HexFormat;
import java.util.List;

/** Verify the APK and print the SHA-256 of its sole signer certificate (DER). */
public final class ApkSigningFingerprint {
    public static void main(String[] args) throws Exception {
        if (args.length != 1) throw new IllegalArgumentException("Provide one APK");
        ApkVerifier.Result result = new ApkVerifier.Builder(new File(args[0])).build().verify();
        if (!result.isVerified()) {
            throw new SecurityException("APK signature did not verify: " + result.getErrors());
        }
        List<X509Certificate> certs = result.getSignerCertificates();
        if (certs.size() != 1) {
            throw new SecurityException("Expected exactly one APK signer; got " + certs.size());
        }
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(certs.get(0).getEncoded());
        System.out.println(HexFormat.of().formatHex(hash));
    }
}
