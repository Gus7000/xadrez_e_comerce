package br.unitins.tp1.xadrez.e.comerce.config;

import org.flywaydb.core.Flyway;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import io.quarkus.runtime.StartupEvent;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import io.quarkus.arc.properties.IfBuildProperty;

@ApplicationScoped
@IfBuildProperty(name = "quarkus.flyway.enabled", stringValue = "true")
public class DatabaseMigrationStartup {

    @Inject
    EntityManager entityManager;

    @Inject
    Flyway flyway;

    @ConfigProperty(name = "quarkus.flyway.enabled", defaultValue = "true")
    boolean flywayEnabled;

    void migrate(@Observes StartupEvent event) {
        if (!flywayEnabled) {
            return;
        }
        entityManager.createNativeQuery("SELECT 1").getSingleResult();
        flyway.migrate();
    }
}