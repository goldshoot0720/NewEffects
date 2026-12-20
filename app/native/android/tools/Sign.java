import com.android.apksig.ApkSigner;
import com.android.apksig.ApkVerifier;
import java.io.File;
import java.nio.file.*;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.*;

public class Sign {
    public static void main(String[] args) throws Exception {
        var dir=Path.of(System.getProperty("user.home"),".config","neweffects");
        var pass=Files.readString(dir.resolve("password")).strip().toCharArray();
        var ks=KeyStore.getInstance(dir.resolve("android-release.p12").toFile(),pass);
        var cert=(X509Certificate)ks.getCertificate("neweffects");
        var config=new ApkSigner.SignerConfig.Builder("neweffects",(PrivateKey)ks.getKey("neweffects",pass), List.of(cert)).build();
        var out=new File(args[1]);
        new ApkSigner.Builder(List.of(config)).setInputApk(new File(args[0])).setOutputApk(out)
            .setV1SigningEnabled(true).setV2SigningEnabled(true).setV3SigningEnabled(true)
            .setV4SigningEnabled(false).build().sign();
        var result=new ApkVerifier.Builder(out).build().verify();
        if(!result.isVerified() || !result.isVerifiedUsingV2Scheme() || !result.isVerifiedUsingV3Scheme() || !cert.equals(result.getSignerCertificates().get(0))) {
            throw new Exception("Verification failed "+result.getErrors());
        }
        System.out.println("Verified Android APK v2+v3 with certificate SHA256 "+HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(cert.getEncoded())));
    }
}
