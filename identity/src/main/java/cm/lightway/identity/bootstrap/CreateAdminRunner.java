package cm.lightway.identity.bootstrap;

import cm.lightway.identity.credentials.application.commands.CreateAdminCommand;
import cm.lightway.identity.credentials.application.commands.CreateAdminHandler;
import cm.lightway.identity.shared.domain.DomainException;
import java.util.List;
import java.util.UUID;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.stereotype.Component;

/**
 * create-admin: run on the server by the technical team, then the process exits.
 * The password comes from an environment variable, never from an argument (arguments end up in the shell
 * history and in the process list).
 *
 *   ADMIN_INITIAL_PASSWORD='...' java -jar identity.jar --create-admin --email=admin@lightway.cm
 */
@Component
class CreateAdminRunner implements ApplicationRunner {

    private final CreateAdminHandler handler;
    private final ConfigurableApplicationContext context;

    CreateAdminRunner(CreateAdminHandler handler, ConfigurableApplicationContext context) {
        this.handler = handler;
        this.context = context;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!args.containsOption("create-admin")) {
            return;
        }
        int exitCode = 0;
        List<String> emails = args.getOptionValues("email");
        String password = System.getenv("ADMIN_INITIAL_PASSWORD");
        if (emails == null || emails.isEmpty() || password == null || password.isBlank()) {
            System.err.println("Usage: ADMIN_INITIAL_PASSWORD='...' java -jar identity.jar --create-admin --email=<address>");
            exitCode = 2;
        } else {
            try {
                UUID id = handler.handle(new CreateAdminCommand(emails.get(0), password));
                System.out.println("Administrator created, id = " + id);
            } catch (DomainException e) {
                System.err.println("Cannot create the administrator: " + e.code() + " - " + e.getMessage());
                exitCode = 1;
            }
        }
        int finalCode = exitCode;
        System.exit(SpringApplication.exit(context, () -> finalCode));
    }
}
