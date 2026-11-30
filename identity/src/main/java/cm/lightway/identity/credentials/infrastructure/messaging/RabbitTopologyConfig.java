package cm.lightway.identity.credentials.infrastructure.messaging;

import org.springframework.amqp.core.TopicExchange;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Only the exchange is declared here. Each consumer (e.g. Notifications) declares its own queue
 * and binds it to the routing keys it needs, with its own .dlq.
 */
@Configuration
class RabbitTopologyConfig {

    @Bean
    TopicExchange identityEventsExchange() {
        return new TopicExchange(IdentityEvents.EXCHANGE, true, false);
    }
}
