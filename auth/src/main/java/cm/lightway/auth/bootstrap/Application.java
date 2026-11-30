package cm.lightway.auth.bootstrap;

import java.util.Arrays;
import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableScheduling;

/** The application class lives in bootstrap/, so scanning is pointed at the whole service package explicitly. */
@SpringBootApplication(scanBasePackages = "cm.lightway.auth")
@ConfigurationPropertiesScan("cm.lightway.auth")
@EntityScan("cm.lightway.auth")
@EnableJpaRepositories("cm.lightway.auth")
@EnableScheduling
public class Application {

    public static void main(String[] args) {
        SpringApplication app = new SpringApplication(Application.class);
        if (Arrays.asList(args).contains("--create-admin")) {
            // One-shot command: random HTTP port, so it never clashes with a running instance.
            app.setDefaultProperties(Map.of("server.port", "0"));
        }
        app.run(args);
    }
}
