---
draft: false
doc_id: d-20261230-164324-4364df
title: formlinedot.com
added_date: "2026-12-30 16:43:24"
last_updated: "2026-12-30"
summary: Replace the old Adobe Portfolio destination with an independent one-page site. Start with the reversed mark and let the portfolio disappear into its dot.
ui_status: proposed
parent_id: d-20261118-235100-64ad2e
---
# formlinedot.com

**Next time, start at iwantmyname.** Check what currently points `formlinedot.com` and `www.formlinedot.com` at Adobe. Set up a separate repository and give the domain a working page and favicon. The reversed mark alone is enough for a first release.

## Where it was left

On 30 December 2026 the public nameservers were `dns1.iwantmyname.com` through `dns3.iwantmyname.com`. Both names resolved to `151.101.128.119` and `151.101.192.119`. An ordinary HTTP request to either returned a 302 from Adobe to `https://portfolio.adobe.com/missing`. The HTTPS certificate matched neither name.

Adobe issued the redirect. The public checks leave open whether the account uses an Adobe integration, individual DNS records or a forwarding rule. Check the account before changing anything.

## Give the domain a home

- [ ] At iwantmyname, record the current settings for the bare domain and `www`. Identify who manages the Adobe connection. Leave mail and unrelated records alone.
- [ ] Find or create a separate GitHub repository, proposed name `formlinedot-site`. Leave the [dotlineform domain](../../site/CNAME) and its deployment alone. Start with one static page and a favicon made by turning the [existing mark](../../docs-viewer/static/icons/dlf-home.svg) through 180°. Check the icon at tab size.
- [ ] If using GitHub Pages, publish the page at its default address first. Choose the preferred public address, provisionally `formlinedot.com`. Verify ownership and add the custom domain in Pages before switching the web records. [GitHub domain verification](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages) · [Custom domain setup](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
- [ ] Replace the old Adobe destination for both names. Once the certificate is ready, enforce HTTPS. Check all four combinations of HTTP, HTTPS, bare domain and `www` in a fresh browser. Each should reach the same secure page, show the correct icon and leave the main portfolio working independently.

## What belongs on the page?

| **dotlineform** | ↔ | **formlinedot** |
| :---: | :---: | :---: |
| *emergence* | | *reduction* |
| forms revealed | | forms hidden |
| minimal | | complex |

The two names originally headed the opening of `_Project Notes/Themes/forms.md`. Consider restoring them as shown above. The surprise is on the right. Enlarge a dot to discover what it is made of and another surface appears. In *form space*, removing noise from photographs of Lego bricks produced a new series of images from the discarded pixels. The 64 fragments of writing took much the same route back into the portfolio.

One site assembles thousands of Works, texts and relationships. The other could contain the same portfolio in a single dot.

**Try the local study** in `Concept drawings/Prototypes/formlinedot.html`. Click the mark to enlarge the dot. Click again to move through six stills from the *formlinedot* colour-sort film. Click the name to put the chosen picture back into the mark. The editable copy is in `Concept drawings/Prototypes/Source/formlinedot.html`. The [formlinedot Project Note](/docs/?collection=project-notes&doc=d-20261204-144454-5a80b5) records the composites, colour and random sorts, extracts and contact sheets. The stills come from the 32:34 film and its opening extract, Works 05272 and 05270.

**Leave open** whether the dot changes on each visit, at an interval or only when touched. Can the visitor ever recover the original image? The page could end there, with no explanation.

**Writing to revisit.** Consider a short Context piece called *dotlineform ↔ formlinedot*. The proposed reverse reading of the [six Themes](Themes_Index.md) follows the same enquiry from experience back towards its instructions, *dream → conditions → vessel → fragment → element → code*. Neither the writing nor the interactive dot needs to hold up the first page.
