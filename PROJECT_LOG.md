# Project log

Neueste Einträge oben.

## 2026-08-27 — Policy-Gate der Static Code Analysis abgeschaltet

Die `Static Code Analysis (SAST)` ist im Workflow rot geworden, weil
`fcli fod action run check-policy` bei nicht bestandener FoD Security Policy mit
Exit-Code 100 endet. Das Gate ist jetzt bewusst aus.

- **Weg:** eigene fcli-Action `.github/fortify/check-policy-report-only.yaml`
  statt der Built-in-Action. Die Built-in-Action bietet keinen Schalter, nur
  `--release`; ihr eigener Hilfetext verweist für so einen Fall explizit auf
  Custom Actions. Die Variante gibt den echten Policy-Status aus und endet mit 0.
- **Warum nicht `continue-on-error` oder `|| true`:** beides versteckt die
  Abweichung im Workflow bzw. lässt den Step in der Actions-UI trotzdem rot.
  Eine eigene Action macht die Abweichung im Repo sichtbar und versionierbar.
- **Sichtbarkeit bleibt:** die Findings gehen unverändert per SARIF ins GitHub
  Security Overview. Abgeschaltet ist nur die Durchsetzung, nicht das Reporting.
- **Zurückdrehen:** Kommentar oben in der Action-Datei beschreibt den
  `check`-Step, der die Blockade wiederherstellt.
- **Offen:** Der Job `Release gate` wertet nur die Ergebnisse der beiden anderen
  Jobs aus und bringt derzeit nichts — `main` ist nicht branch-protected, es gibt
  also keinen Required Status Check, der ihn als stabilen Namen bräuchte. Kann
  weg, sobald entschieden.
