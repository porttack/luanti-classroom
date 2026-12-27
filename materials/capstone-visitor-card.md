---
layout: page
title: "Luanti Lab Showcase: Visitor Card"
permalink: /capstone-visitor-card/
---

<!-- DRAFT NOTES (delete before publishing)
Print page for the unit 20 showcase, two cards to a sheet. Added by Claude so invited visitors can judge against the rubric (unit 20) without reading a team's diary. It uses four of the seven rows from /capstone-rubric/. Delete it if you would rather visitors use the full rubric.
Not tried. -->

<style>
  .vc { border: 2px solid #333; padding: 0.7em 0.9em; margin-bottom: 1.2em; background: #fff; }
  .vc table { display: table; width: 100%; margin: 0.5em 0; }
  .vc td:last-child, .vc th:last-child { width: 8em; text-align: center; white-space: nowrap; }
  .vc-line { border-bottom: 1px solid #333; height: 1.7em; }
  .vc-cut { border-top: 2px dashed #777; margin: 0 0 1.2em; }
  .vc-print { margin-bottom: 1em; }
  @page { size: letter; margin: 0.4in; }
  @media print {
    header.top, .vc-print, h1.page-title { display: none !important; }
    body { background: #fff; font-size: 11pt; line-height: 1.35; }
    .wrap, main.wrap, .panel { max-width: none; padding: 0; margin: 0; border: 0; box-shadow: none; background: #fff; }
    .vc { page-break-inside: avoid; }
    .license-notice { margin-top: 0; }
  }
</style>

<p class="vc-print"><button type="button" onclick="window.print()">Print</button></p>

{% for copy in (1..2) %}
<div class="vc">
<p><strong>Luanti Lab Showcase.</strong> Watch the team present, then circle a score on each line. <strong>2</strong> yes, clearly. <strong>1</strong> partly. <strong>0</strong> not at all.</p>
<p><strong>Team:</strong> ______________________ &nbsp; <strong>Date:</strong> ____________</p>
<table>
<tr><th>Did the team...</th><th>Score</th></tr>
<tr><td>say what they set out to build and how it changed?</td><td>0 &nbsp; 1 &nbsp; 2</td></tr>
<tr><td>say what worked, what didn't and what they tried?</td><td>0 &nbsp; 1 &nbsp; 2</td></tr>
<tr><td>each show something they built or coded and explain it?</td><td>0 &nbsp; 1 &nbsp; 2</td></tr>
<tr><td>say what they would do next?</td><td>0 &nbsp; 1 &nbsp; 2</td></tr>
</table>
<p>One thing this team did well. Name a choice they made.</p>
<div class="vc-line"></div>
<div class="vc-line"></div>
</div>
{% if forloop.first %}<div class="vc-cut"></div>{% endif %}
{% endfor %}
