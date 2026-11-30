package cm.lightway.auth.architecture;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.importer.ImportOption;
import com.tngtech.archunit.junit.AnalyzeClasses;
import com.tngtech.archunit.junit.ArchTest;
import com.tngtech.archunit.lang.ArchRule;

/** Mandatory architecture tests (19.12): they block the CI when a dependency rule is broken (6, 7.1). */
@AnalyzeClasses(packages = "cm.lightway.auth", importOptions = ImportOption.DoNotIncludeTests.class)
class ArchitectureTest {

    @ArchTest
    static final ArchRule domain_has_no_framework = noClasses().that().resideInAPackage("..domain..")
            .should().dependOnClassesThat().resideInAnyPackage(
                    "org.springframework..", "jakarta..", "org.hibernate..", "com.nimbusds..", "com.fasterxml..");

    @ArchTest
    static final ArchRule domain_does_not_depend_on_outer_layers = noClasses().that().resideInAPackage("..domain..")
            .should().dependOnClassesThat().resideInAnyPackage(
                    "..application..", "..infrastructure..", "..presentation..", "..api..");

    @ArchTest
    static final ArchRule application_does_not_depend_on_adapters = noClasses().that().resideInAPackage("..application..")
            .should().dependOnClassesThat().resideInAnyPackage("..infrastructure..", "..presentation..");

    @ArchTest
    static final ArchRule presentation_does_not_touch_aggregates_or_repositories = noClasses()
            .that().resideInAPackage("..presentation..")
            .should().dependOnClassesThat().resideInAnyPackage("..domain.model..", "..domain.repositories..");

    @ArchTest
    static final ArchRule sessions_only_uses_the_credentials_facade = noClasses()
            .that().resideInAPackage("..auth.sessions..")
            .should().dependOnClassesThat().resideInAnyPackage(
                    "..auth.credentials.domain..", "..auth.credentials.application..",
                    "..auth.credentials.infrastructure..", "..auth.credentials.presentation..");

    @ArchTest
    static final ArchRule credentials_does_not_use_sessions = noClasses()
            .that().resideInAPackage("..auth.credentials..")
            .should().dependOnClassesThat().resideInAPackage("..auth.sessions..");
}
