# Realizes: the site's side of the Members contract (platform docs/MEMBERS.md §7): the
#   template-owned Pages Function functions/ferst-api/[[path]].ts.
# Vision: a site's visitors sign in on the site itself, with first-party cookies and no CORS,
#   while the members service always knows which site is asking.
@members @e2e
Feature: The site passes its members' requests to Ferst, on its own address
  As a visitor signing in on an organisation's site
  I want my sign-in to stay on that site's own address
  so that my session is the site's, and no other site can use it

  # Which members service: the one of the platform the site belongs to, as its own build says
  # (the CMS's `base_url` in /admin/config.yml, written from ferst-site.json's gitBase). A site on
  # the production platform keeps its test copies there too (2026-12-04: Cindara's test copy was
  # sent to the dev service, which doesn't know it).
  Scenario Outline: A site on the production platform talks to the production service, test copies too
    Given the site's platform is "https://signin.ferst.co.uk"
    When the site "<host>" is asked for "/ferst-api/members/me?x=1"
    Then the request goes to "https://members.ferst.co.uk/members/me?x=1"

    Examples:
      | host                      |
      | www.example.org           |
      | parish.pages.dev          |
      | dev.parish.pages.dev      |
      | stage.parish.pages.dev    |
      | 1a2b3c4d.parish.pages.dev |

  Scenario Outline: A site on the dev platform talks to the dev service, live address too
    Given the site's platform is "https://signin-dev.ferst.co.uk"
    When the site "<host>" is asked for "/ferst-api/members/me"
    Then the request goes to "https://members-dev.ferst.co.uk/members/me"

    Examples:
      | host                   |
      | trial.pages.dev        |
      | dev.trial.pages.dev    |

  Scenario Outline: Without its platform to go by, test copies and previews talk to the dev service
    When the site "<host>" is asked for "/ferst-api/members/me"
    Then the request goes to "<service>"

    Examples:
      | host                      | service                                      |
      | www.example.org           | https://members.ferst.co.uk/members/me      |
      | parish.pages.dev          | https://members.ferst.co.uk/members/me      |
      | dev.parish.pages.dev      | https://members-dev.ferst.co.uk/members/me  |
      | 1a2b3c4d.parish.pages.dev | https://members-dev.ferst.co.uk/members/me  |

  Scenario: The service is told which site is asking, and who the visitor is
    Given the visitor's address is "203.0.113.7"
    And the browser claims the site is "evil.example" and the visitor is "198.51.100.1"
    When the site "www.example.org" is asked for "/ferst-api/members/me"
    Then the service is told the site is "www.example.org"
    And the service is told the visitor is "203.0.113.7"

  Scenario: The sign-in cookie and the page's origin pass through untouched
    Given the browser sends the cookie "__Host-ferst_member=abc123"
    And the browser's origin is "https://www.example.org"
    When the site "www.example.org" is sent "POST" "/ferst-api/members/sign-out"
    Then the service receives the cookie "__Host-ferst_member=abc123"
    And the service receives the origin "https://www.example.org"
    And the origin matches the site the service is told about

  Scenario: The service's answer comes back untouched, cookie and all
    Given the service answers 200 with the cookie "__Host-ferst_member=xyz; Path=/; HttpOnly; Secure; SameSite=Lax"
    When the site "www.example.org" is sent "POST" "/ferst-api/members/sign-in/verify"
    Then the visitor gets 200 with the cookie "__Host-ferst_member=xyz; Path=/; HttpOnly; Secure; SameSite=Lax"
    And redirects are not followed

  Scenario: A path can never lead to another host
    When the site "www.example.org" is asked for "/ferst-api//elsewhere.example/steal"
    Then the request goes to the host "members.ferst.co.uk"
