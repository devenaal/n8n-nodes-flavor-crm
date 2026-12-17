# n8n-nodes-flavor-crm

Community node for Flavor CRM leads in n8n.

## Install

In n8n, open **Settings → Community nodes → Install** and enter:

```
n8n-nodes-flavor-crm
```

## Credential

Create a **Flavor CRM API** credential:

- **Base URL**: the Flavor site, with no trailing slash. Example: `https://school.example.com`
- **n8n Token**: the token from Flavor **Settings → Integrations Set Up → n8n Integration**

Turn n8n on in Flavor and save before generating the token.

## Operations

The node has one resource, Lead:

| Operation | Required fields |
| --- | --- |
| Create | Branch ID, Lead Name |
| Get | Lead ID |
| Update | Lead ID, plus any fields to change |
| Change Status | Lead ID, Status |
| Delete | Lead ID |

Delete removes the lead permanently.

Status is the school's own status text, such as New, Pending, Converted, Lost Leads, Verified, or Free Trial.

## Example

1. Add any trigger, such as **Trigger manually**.
2. Add **Flavor CRM**.
3. Choose **Lead → Create**.
4. Set Branch ID and Lead Name.
5. Select the Flavor CRM API credential and run the workflow.

A successful run returns `success: true` and the lead fields from Flavor.
