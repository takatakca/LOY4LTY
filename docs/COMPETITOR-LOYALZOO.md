# Direct competitor review — Loyalzoo (Clover)

**Reviewed:** 2026-12-06  
**Scope:** one direct competitor for Clover merchant loyalty. Public product and help-centre pages only; no account access, trial, subscription or provider contact.

## Competitor

**Loyalzoo Digital Loyalty / Clover** — https://loyalzoo.com/ and Clover App Market listing: https://www.clover.com/appmarket/apps/7D9QZZXRJX7GE

Loyalzoo is a direct competitor because it offers points-based and stamp-card loyalty integrated with Clover POS.

## Capabilities verified from Loyalzoo's public pages

1. **Points and stamp cards:** custom points or stamps, reward rules based on visits, spend or selected items, and tiered rewards.
2. **Smart Groups:** customer groups based on purchase behaviour or milestones.
3. **Automated and manual marketing:** promotions and points updates through SMS, email and push notifications.
4. **Receipt QR enrollment:** QR codes on Clover receipts let customers register or earn points after purchase.
5. **Customer-facing check-in:** customers can add themselves at a customer-facing check-in screen; Loyalzoo also documents phone/email receipt association and several Clover register flows.
6. **Multi-location and reporting:** customer recognition across locations, merchant dashboards and weekly reporting.

### Primary sources

- Loyalzoo product overview: https://loyalzoo.com/
- Clover App Market listing: https://www.clover.com/appmarket/apps/7D9QZZXRJX7GE
- Automatic points on Clover: https://help.loyalzoo.com/en/articles/5311903-automatic-loyalty-points-on-clover
- QR enrollment from receipts: https://help.loyalzoo.com/en/articles/9083846-sign-up-customers-using-receipts-clover-godaddy-poynt-and-mx-pos
- Smart Groups and product capabilities: https://loyalzoo.com/

## LOY4LTY comparison

| Capability | LOY4LTY verified state | Competitive assessment |
|---|---|---|
| Phone-first customer identity | Built; E.164 phone ledger per merchant | LOY4LTY differentiator |
| Points on confirmed Clover payments | Built in code; production webhook auth is currently missing | Not live-certified |
| Order discount redemption | Built in code; requires authorized merchant acceptance | Not live-certified |
| Refund reversal | Added in this finalization branch; not yet merged/deployed | Parity work in progress |
| Smart Groups | Added in this finalization branch: new, active, at-risk, dormant, top 10% lifetime points | Parity work in progress |
| Tiered rewards | Configurable by lifetime points in PR #7; benefit application is merchant-defined and not automatically discounted | Partial parity |\n| Stamp cards | One stamp per confirmed payment, idempotent; full refund/void reverses stamp and completed-card bonus; rules lock after first stamp | Partial parity |
| Receipt QR self-enrollment | Revocable token, locally generated SVG, public phone enrollment with program consent; manual receipt insertion only, no automatic Clover receipt-template integration | Partial parity |
| Customer-facing self-check-in | Not implemented as a customer UI | Gap |
| SMS/email/push campaigns | Not implemented; email policy is SMTP only and no external send is authorized | Gap; do not enable without consent, owner authorization and provider setup |
| Multi-location shared balance | Current ledger is scoped per Clover merchant | Cross-location aggregation needs an explicit trusted merchant-group design |
| Analytics dashboard | Member/points totals and recent ledger exist | Partial parity |

## Feature added from this review

**Smart Groups (VIP)** are implemented in the finalization branch:

- New members: joined within 30 days
- Active: activity within 30 days, excluding new members
- At risk: no activity for 31–90 days
- Dormant: no activity for more than 90 days
- Top members: top 10% by lifetime points earned

The view is read-only, merchant-scoped, and sends no messages. It does not depend on Resend, Twilio, or another external provider. Lists are capped at 20 members per segment; the dashboard warns when the underlying merchant record scan reaches its 10,000-record cap.

## Not implemented yet (deliberate release gates)

- **Automatic QR printing on Clover receipts:** the local SVG and secure public enrollment page exist in PR #7, but the QR is not injected into Clover's receipt template or print flow. The merchant must add it through a supported Clover receipt mechanism; validate on a real supported device before claiming automatic receipt parity.
- **Marketing automation:** requires merchant-approved content, opt-in/consent records, unsubscribe handling, rate limits and a configured SMTP-only email path. No campaign sends are made by this work.
- **Advanced tier benefits and reward expiry:** the current tier is descriptive and based on lifetime points; automatic discount benefits, expiry, redemption catalog and tier-specific offers remain to be implemented.
- **Stamp-card campaign lifecycle:** current settings lock after first stamp; archive/reset/new campaign management and campaign expiry remain gaps.
- **Cross-location programs:** must not merge unrelated Clover merchants. Requires an explicit merchant-group ownership map and owner authorization.

## Decision

LOY4LTY should compete on **phone-first identity, reliable payment/refund accounting, clear customer groups and a Québec-French-first merchant experience**. Smart Groups is the first competitor-derived addition shipped in code. Receipt QR enrollment and automated marketing remain roadmap gaps, not claims of current functionality.

— Taktak · 2026-12-06
