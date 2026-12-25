// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { PrismContent } from './types';

export const prismDe: PrismContent = {
  meta: {
    title: 'Prism 6: Feldwerte auswählen statt erzeugen | Docuvate',
    description:
      'Wie Docuvate Prism 6 Felder aus Dokumenten liest: kurz erklärt, dann Aufbau, Mathematik, Ergebnisse und Grenzen.',
  },
  title: 'Feldwerte auswählen statt erzeugen',
  lead: 'Ein kleines Modell mit rund 528.500 Gewichten liest Schemafelder aus Dokumenten, auf der CPU und immer mit Fundstelle.',
  status: 'Versuch, nicht freigegeben',
  model: 'Modell',
  date: 'Stand 25. Dezember 2026',
  abstractTitle: 'Zusammenfassung',
  abstract:
    'Prism beantwortet die Frage, welche Stelle eines Dokuments den Wert eines Felds enthält. Es schreibt keinen Text, sondern bewertet alle Stellen, die der Form nach passen, und eine zusätzliche Antwort: „nicht im Dokument“. Feldnamen und Beschriftungen vergleicht es über gelernte Projektionen von Zeichenfolgen; bis zu drei bestätigte Werte aus anderen Dokumenten fließen direkt ein. Prism 6 legt außerdem Seiten desselben Aufbaus übereinander und prüft, welche Beträge sich ergänzen. Auf Dokumenten aus 29 Quellen, die das jeweils befragte Modell nicht kannte, füllt es nach drei Beispielen 82,3 % der Werte richtig aus (bisheriges Modell: 60,4 %) und 2,0 % falsch (7,3 %). Diese Quellen waren schon während der Entwicklung in Gebrauch, ein unabhängiger Test steht aus. Echte deutsche Haushaltspost war nicht darunter.',
  figureName: 'Abbildung',
  tableName: 'Tabelle',
  sections: [
    {
      id: 'kurz',
      heading: 'Kurz erklärt',
      blocks: [
        {
          p: 'Auf einer Rechnung stehen viele Zahlen, aber nur eine ist der Betrag, den Sie zahlen sollen. Prism findet für jedes Feld, das Sie in Docuvate angelegt haben, die passende Stelle im Dokument. Es schreibt nichts selbst, sondern zeigt auf etwas, das dort steht. Sie können jede Antwort mit einem Blick nachprüfen.',
        },
        {
          p: 'Je öfter Sie Werte bestätigen, desto besser wird es: Hat Prism eine Rechnung eines Absenders gesehen, findet es die Werte auf der nächsten meist sicher. Das geschieht sofort und nur in Ihrem Docuvate. Prism ist klein genug für einen gewöhnlichen Rechner ohne Grafikkarte und sendet nichts an fremde Dienste.',
        },
        { h3: 'Neu in Prism 6', id: 'neu' },
        {
          list: [
            <>
              <strong>Werte über mehrere Zeilen.</strong> Prism kann nun auch Text auswählen, der
              über bis zu drei Zeilen läuft, etwa eine Anschrift.
            </>,
            <>
              <strong>Längere Tabellen stören weniger.</strong> Prism legt das neue Dokument
              gedanklich über das bestätigte. Rutscht die Summe nach unten, weil mehr Posten
              darüberstehen, sucht es sie dort.
            </>,
            <>
              <strong>Beträge, die zusammengehören.</strong> Netto und Steuer sollten den
              Gesamtbetrag ergeben. Prism nutzt das als Hinweis, rechnet aber nie selbst einen Wert
              aus.
            </>,
            <>
              <strong>Schräge Scans und Fotos</strong> werden zum Lesen gerade gelegt. Die
              Fundstelle bleibt dort, wo sie auf Ihrer Seite ist.
            </>,
          ],
        },
        { h3: 'Ausprobieren', id: 'ausprobieren' },
        {
          p: (
            <>
              Prism 6 ist ein Versuch und noch nicht freigegeben. Administratoren schalten es unter{' '}
              <strong>Administration → ML-Pipeline</strong> bei prism-fusion-6 mit{' '}
              <strong>Ausprobieren</strong> ein. Das bisherige Modell arbeitet weiter, Prism ergänzt
              bei neuen Dokumenten Vorschläge. Gespeichert wird nur, was Sie übernehmen.
            </>
          ),
        },
        {
          p: 'Wie das im Einzelnen funktioniert, was wir gemessen haben und wo die Grenzen liegen, steht in den folgenden Abschnitten.',
        },
      ],
    },
    {
      id: 'aufgabe',
      heading: 'Aufgabe',
      blocks: [
        {
          p: (
            <>
              Gegeben sind ein Dokument und ein Feld <i>f</i> mit Name, optionaler Beschreibung und
              Typ (Datum, Betrag, Zahl oder Text). Gesucht ist die Stelle, an der der Wert steht.
              Ein Sprachmodell würde den Wert als Text erzeugen und könnte dabei etwas erfinden.
              Prism wählt aus einer endlichen Menge von Stellen. Jede Antwort hat deshalb Seite und
              Position, und „nicht im Dokument“ ist eine Antwort wie jede andere.
            </>
          ),
        },
        {
          p: 'Der Name beschreibt die Idee: Ein Dokument geht hinein, und Prism zerlegt jede Stelle in mehrere Blickwinkel, wie ein Prisma einen Lichtstrahl. Alle Texte laufen dabei durch dieselbe feste Kodierung (Abschnitt 4.1), erst die Projektionen danach sind gelernt.',
        },
        {
          figure: 'rays',
          caption:
            'Vier Blickwinkel auf dieselbe Stelle: Was bedeutet die Beschriftung, was steht daneben, wo steht der Wert, wie ist er geschrieben? Das Bild der Seite selbst wertet Prism nicht aus.',
        },
        {
          figure: 'network',
          caption:
            'Aufbau. Ein kleines Netz bewertet jede Stelle einzeln, das Feld selbst liefert den Wert für „nicht im Dokument“. Softmax stellt alle Antworten in Konkurrenz.',
        },
      ],
    },
    {
      id: 'stellen',
      heading: 'Mögliche Stellen',
      blocks: [
        {
          p: (
            <>
              Aus den Wörtern und ihren Positionen entsteht eine Liste <i>A</i> aller Datumsangaben,
              Beträge, Zahlen und Satzteile, dazu Anfang und Ende längerer Wortgruppen und Text über
              bis zu drei Zeilen. Schräge Seiten werden vorher gerade gelegt. Dieser Schritt
              entscheidet nur über die Form, nie über die Bedeutung. Zu jeder Stelle{' '}
              <i>
                a<sub>i</sub>
              </i>{' '}
              gehören ihr Text{' '}
              <i>
                v<sub>i</sub>
              </i>
              , die Wörter links davon{' '}
              <i>
                l<sub>i</sub>
              </i>{' '}
              sowie darüber{' '}
              <i>
                o<sub>i</sub>
              </i>
              , rechts davon{' '}
              <i>
                r<sub>i</sub>
              </i>{' '}
              und der Kopf ihrer Tabellenspalte{' '}
              <i>
                h<sub>i</sub>
              </i>
              . Zur Wahl stehen die Arten <i>K</i>, die zum Feldtyp passen, und die leere Antwort ∅:
            </>
          ),
        },
        {
          formula: 'answers',
          label: 'Antwortmenge: alle Stellen, deren Art zum Feldtyp passt, und die leere Antwort',
        },
        {
          figure: 'example',
          caption: (
            <>
              Zum Ausprobieren: eine erfundene Rechnung und die tatsächlichen Ausgaben von{' '}
              <span className="prism-model">prism-fusion-6</span>, jedes Feld einzeln gefragt. „Zu
              zahlen“ steht nirgends auf dem Papier. Ohne Beispiel reicht es für einen Vorschlag,
              mit einer bestätigten früheren Rechnung desselben Absenders wird der Wert übernommen.
              Bei der Rechnungsnummer liegt Prism ohne Beispiel daneben, und eine Kundennummer gibt
              es auf dem Papier gar nicht. Deshalb entscheidet bei Vorschlägen ein Mensch.
            </>
          ),
        },
      ],
    },
    {
      id: 'merkmale',
      heading: 'Merkmale',
      blocks: [
        {
          p: (
            <>
              Jede Stelle wird durch 78 Zahlen{' '}
              <i>
                m<sub>i</sub>
              </i>{' '}
              beschrieben, dazu kommen sechs gelernte Ähnlichkeiten{' '}
              <i>
                s<sub>i</sub>
              </i>
              .
            </>
          ),
        },
        {
          table: {
            head: ['Gruppe', 'Zahl', 'Was sie beschreibt'],
            numeric: [1],
            rows: [
              [
                'Form',
                '9',
                'Art der Stelle, Währungszeichen, Länge, Wortzahl, Anteil Ziffern und Großbuchstaben',
              ],
              [
                'Ort',
                '8',
                'Position, Breite, relative Schrifthöhe, Spalte, Zeile, erste und letzte Seite',
              ],
              [
                'Zuschnitt',
                '4',
                'ob die Stelle eine ganze Wortgruppe ist oder ein Teil davon, Zahl der Zeilen',
              ],
              [
                'Umgebung',
                '8',
                'ob links, rechts, oben und im Spaltenkopf Text steht, Länge, Ziffern, ob die Stelle selbst als Beschriftung dient',
              ],
              [
                'Rang im Dokument',
                '6',
                'größter und letzter Betrag, frühestes und spätestes Datum, Wiederholungen',
              ],
              [
                'Summen',
                '4',
                'ob sich der Betrag mit anderen auf der Seite ergänzt, etwa Netto und Steuer',
              ],
              [
                'Feld',
                '18',
                'Feldtyp, direkte Ähnlichkeit von Name und Beschreibung mit Umgebung und Wert',
              ],
              [
                'Beispielwerte',
                '4',
                'Ähnlichkeit mit Beispielwerten, die im Schema des Felds stehen',
              ],
              [
                'Beispiele',
                '13',
                'Ähnlichkeit mit bestätigten Werten: Umgebung, Schreibweise, Ort, Seite, Zuschnitt',
              ],
              [
                'Seitenvergleich',
                '4',
                'Nähe zu dem Ort, an dem der bestätigte Wert auf dieser Seite stehen müsste',
              ],
            ],
          },
          caption: 'Die 78 Merkmale einer Stelle.',
        },
        { h3: 'Text als Zeichenfolgen', id: 'zeichenfolgen' },
        {
          p: (
            <>
              Texte werden kleingeschrieben, Ziffern durch 0 ersetzt und in alle Folgen <i>G</i> aus
              drei bis fünf Zeichen zerlegt. Eine Hashfunktion <i>h</i> (BLAKE2b) verteilt sie auf
              4.096 Plätze [1]. So braucht Prism kein Wörterbuch und kommt mit Tippfehlern,
              Zusammensetzungen und neuen Wörtern zurecht:
            </>
          ),
        },
        { formula: 'hash', label: 'Normierter Vektor der gehashten Zeichenfolgen eines Textes' },
        { h3: 'Gelernte Ähnlichkeit', id: 'aehnlichkeit' },
        {
          p: (
            <>
              „Zahlbar bis“ und „Fällig am“ haben kaum Zeichen gemeinsam. Vier gelernte Matrizen{' '}
              <i>Q</i>, <i>C</i>,{' '}
              <i>
                Q<sub>v</sub>
              </i>
              , <i>V</i> ∈ ℝ<sup>4096×32</sup> bilden Feldname, Umgebung und Wert deshalb in einen
              Raum mit 32 Dimensionen ab, in dem gleichbedeutende Beschriftungen nahe beieinander
              liegen. Hat das Feld eine Beschreibung, zählt sie halb so viel wie der Name:
            </>
          ),
        },
        {
          formula: 'similarity',
          label:
            'Gelernte Ähnlichkeit des Felds mit Text links, oben und rechts, mit dem Spaltenkopf und dem Wert, sowie das Maximum aus links und oben',
        },
        { h3: 'Bestätigte Beispiele', id: 'beispiele' },
        {
          p: (
            <>
              Hat ein Mensch den Wert des Felds in anderen Dokumenten bestätigt, vergleicht Prism
              jede Stelle mit bis zu drei solchen Beispielen <i>j</i>: ob die Beschriftung gleich
              ist (
              <i>
                e<sub>i</sub>
              </i>
              ), ob der Wert ähnlich geschrieben ist und ob er an ähnlicher Position <i>π</i> steht
              (
              <i>
                q<sub>i</sub>
              </i>
              ). Ein neues Beispiel wirkt sofort, ohne neues Training:
            </>
          ),
        },
        {
          formula: 'examples',
          label: 'Ähnlichkeit der Umgebung mit den Beispielen und Nähe der Position',
        },
        { h3: 'Seiten übereinanderlegen', id: 'seitenvergleich' },
        {
          p: (
            <>
              Steht über der Summe eine längere Tabelle, hilft die alte Position nicht weiter.
              Wortlaute <i>k</i>, die auf beiden Seiten genau einmal vorkommen, dienen deshalb als
              Anker. Ihre Verschiebung sagt, wohin der bestätigte Wert gerückt ist. Gebildet wird
              ihr gewichteter Median, nahe Anker zählen mehr:
            </>
          ),
        },
        {
          formula: 'registration',
          label:
            'Erwarteter Ort: alter Ort plus gewichteter Median der Verschiebungen aller Anker; das Gewicht fällt mit dem Abstand',
        },
      ],
    },
    {
      id: 'netz',
      heading: 'Netz',
      blocks: [
        {
          p: (
            <>
              Merkmale und Ähnlichkeiten laufen durch eine einzige verdeckte Schicht mit 48
              Einheiten. Dieselben Gewichte gelten für jede Stelle, die Reihenfolge der Stellen
              spielt daher keine Rolle. Den Wert der leeren Antwort bestimmen 13 Merkmale{' '}
              <i>
                n<sub>f</sub>
              </i>{' '}
              des Felds, etwa die Zahl der Stellen und die beste Ähnlichkeit:
            </>
          ),
        },
        {
          formula: 'network',
          label:
            'Netz: Eingabe mit 84 Werten, eine ReLU-Schicht, lineare Ausgabe; eigener Wert für die leere Antwort',
        },
        {
          p: 'Ohne bestätigtes Beispiel werden Satzteile und mehrzeilige Texte etwas abgewertet. Fragt Docuvate mehrere Felder zugleich, treten sie dann in Wettbewerb: Beansprucht ein Feld eine Stelle deutlich, wird sie für andere Felder unwahrscheinlicher. Softmax macht daraus Wahrscheinlichkeiten über alle Antworten:',
        },
        { formula: 'softmax', label: 'Softmax über alle Stellen und die leere Antwort' },
        {
          p: 'Zusammen sind das 528.500 Gewichte. Die Projektionen werden mit 8 Bit gespeichert, die Modelldatei ist 0,8 MB groß. Zum Rechnen genügt NumPy.',
        },
        { h3: 'Beträge, die sich ergänzen', id: 'summen' },
        {
          p: (
            <>
              Aus den Namen dreier Felder schätzt Prism, mit welcher Wahrscheinlichkeit <i>s</i> das
              erste die Summe der beiden anderen ist, etwa Gesamtbetrag, Netto und Steuer. Dann
              bewertet es die Kombinationen ihrer wahrscheinlichsten Beträge gemeinsam. Der Anteil{' '}
              <i>ρ</i> der Kombinationen, die zufällig aufgehen, dämpft den Hinweis:
            </>
          ),
        },
        {
          formula: 'sum',
          label:
            'Gemeinsame Wahrscheinlichkeit dreier Beträge: Produkt der einzelnen, erhöht, wenn a plus b gleich c ist',
        },
        {
          p: 'Geht keine Kombination auf, bleibt alles, wie es war. Prism setzt nie einen errechneten Wert ein.',
        },
      ],
    },
    {
      id: 'training',
      heading: 'Ablauf und Training',
      blocks: [
        {
          p: 'So liest Prism die Felder eines Dokuments. Text, Positionen und Merkmale, die nicht vom Feld abhängen, werden nur einmal berechnet:',
        },
        {
          algorithm: {
            title: 'Algorithmus 1: Felder eines Dokuments lesen',
            steps: [
              <>
                Alle Stellen <i>A</i> aus den Wörtern des Dokuments bilden und ihre festen Merkmale
                berechnen.
              </>,
              'Je Feld bis zu drei bestätigte Werte aus anderen Dokumenten heraussuchen.',
              <>
                Je Feld die passenden Stellen{' '}
                <i>
                  A<sub>f</sub>
                </i>{' '}
                auswählen. Gibt es keine, bleibt das Feld offen.
              </>,
              'Merkmale und Ähnlichkeiten bilden und das Netz auf jede Stelle anwenden.',
              'Alle Felder gemeinsam abgleichen, mit Softmax vergleichen und Summen berücksichtigen.',
              'Den besten Wert in eine Sicherheit umrechnen und entscheiden: übernehmen, vorschlagen oder offen lassen.',
            ],
          },
        },
        {
          p: 'Trainiert wurde prism-fusion-6 mit 341.475 Fragen aus 10.660 Dokumenten in sechs Durchläufen, 2.919 weitere Dokumente dienten zur Prüfung während des Trainings.',
        },
      ],
    },
    {
      id: 'entscheidung',
      heading: 'Sicherheit und Entscheidung',
      blocks: [
        {
          p: (
            <>
              Steht derselbe Wert mehrmals im Dokument, etwa in Kopf und Fuß, zählen seine Stellen
              zusammen:
            </>
          ),
        },
        {
          formula: 'value',
          label: 'Wahrscheinlichkeit eines Werts: Summe über alle Stellen, an denen er steht',
        },
        {
          p: (
            <>
              Der wahrscheinlichste Wert wird mit Platt-Skalierung [2] in eine Sicherheit <i>ĉ</i>{' '}
              umgerechnet, die der gemessenen Trefferquote entspricht. Dabei zählt mit, wie gut die
              Stelle in Beschriftung, Ort und Zuschnitt zu allen Beispielen passt (<i>g</i>):
            </>
          ),
        },
        {
          formula: 'calibration',
          label: 'Platt-Skalierung mit Alpha, Beta und Gamma aus der folgenden Tabelle',
        },
        {
          table: {
            head: ['Frage', 'α', 'β', 'γ', 'Grenze τ'],
            numeric: [1, 2, 3, 4],
            rows: [
              ['Ohne bestätigtes Beispiel', '0,985', '0,099', '–', '0,988'],
              ['Mit Beispiel', '0,714', '0,027', '1,860', '0,840'],
            ],
          },
          caption: 'Einstellungen von prism-fusion-6. Ohne Beispiel ist die Grenze strenger.',
        },
        {
          p: (
            <>
              Ab der Grenze <i>τ</i> wird ein Wert ohne Rückfrage übernommen. Sie stammt aus
              Dokumentquellen, die im Training nicht vorkamen, weil bekannte Quellen ein Modell zu
              sicher aussehen lassen:
            </>
          ),
        },
        { formula: 'decision', label: 'Entscheidung: offen, übernehmen oder vorschlagen' },
        {
          p: 'Ein Feld gilt als bekannt, wenn sein Name einem der 869 trainierten Namen ähnelt (Kosinus ab 0,6). Ein unbekanntes Feld ohne Beispiel wird höchstens vorgeschlagen, nie ausgefüllt.',
        },
      ],
    },
    {
      id: 'ergebnisse',
      heading: 'Ergebnisse',
      blocks: [
        {
          p: 'Gemessen wurde auf Dokumenten aus 29 Quellen. Jede Quelle beantwortete ein Modell, das sie im Training nie gesehen hatte. Gezählt sind Werte, die ohne Zutun eines Menschen ausgefüllt würden.',
        },
        {
          table: {
            head: ['Modell', 'Richtig ausgefüllt', 'Falsch ausgefüllt'],
            numeric: [1, 2],
            rows: [
              ['Bisheriges Modell', '60,4 %', '7,3 %'],
              ['Prism 6', '82,3 %', '2,0 %'],
            ],
          },
          caption: 'Mittel über 29 Quellen, drei bestätigte Beispiele je Feld.',
        },
        {
          p: 'Ein Teil der Quellen besteht aus künstlich erzeugten Seiten. Auf den echten Dokumenten allein ist die Aufgabe schwerer:',
        },
        {
          table: {
            head: ['Modell', 'Richtig ausgefüllt', 'Falsch ausgefüllt'],
            numeric: [1, 2],
            rows: [
              ['Bisheriges Modell', '51,3 %', '6,3 %'],
              ['Prism 6', '74,1 %', '4,0 %'],
            ],
          },
          caption: 'Nur echte Dokumente, drei bestätigte Beispiele je Feld.',
        },
        {
          p: 'Ohne ein einziges Beispiel hält sich Prism 6 zurück: Es füllt 7,6 % der Werte aus und liegt dabei so gut wie nie falsch (bisheriges Modell: 2,9 % richtig, 3,6 % falsch). Die übrigen Felder bleiben offen oder werden nur vorgeschlagen.',
        },
        {
          p: 'Auf zwei x86-Kernen braucht Prism 6 je Dokument im Mittel (Median) 30 ms ohne Beispiele und 110 bis 140 ms mit drei Beispielen, nachdem der Text gelesen ist.',
        },
      ],
    },
    {
      id: 'grenzen',
      heading: 'Grenzen',
      blocks: [
        {
          list: [
            <>
              <strong>Kein unabhängiger Test.</strong> Alle 29 Quellen waren schon in früheren
              Runden der Entwicklung in Gebrauch. Für ein sauberes Urteil braucht es neue Dokumente.
            </>,
            <>
              <strong>Keine echte deutsche Haushaltspost.</strong> Eine offene Sammlung fehlt. Die
              deutschen Testseiten sind erzeugt oder Musterrechnungen.
            </>,
            <>
              <strong>Verglichen wird Modell gegen Modell.</strong> In Docuvate folgt auf das
              bisherige Modell noch eine Suche nach der Beschriftung. Sie ist hier nicht enthalten.
            </>,
            <>
              <strong>Lesefehler bleiben Lesefehler.</strong> Hat die Texterkennung einen Buchstaben
              verwechselt, übernimmt Prism ihn so.
            </>,
            <>
              <strong>Immer gleiche Vordrucke.</strong> Sehen alle Dokumente eines Absenders genau
              gleich aus, kann das bisherige Modell mehr Werte ausfüllen.
            </>,
            <>
              <strong>Nur markierte Beispiele zählen.</strong> Prism lernt aus bestätigten Werten,
              deren Fundstelle bekannt ist. Ein nur eingetippter Wert hilft ihm nicht.
            </>,
            <strong>ARM ist nicht gemessen.</strong>,
          ],
        },
      ],
    },
    {
      id: 'quellen',
      heading: 'Quellen',
      blocks: [
        {
          references: [
            'Weinberger et al.: Feature Hashing for Large Scale Multitask Learning. ICML 2009.',
            'Platt: Probabilistic Outputs for Support Vector Machines and Comparisons to Regularized Likelihood Methods. 1999.',
          ],
        },
        {
          p: (
            <>
              Code und Gewichte liegen offen im{' '}
              <a href="https://github.com/Docuvate/docuvate/tree/main/apps/worker/models/prism/prism-fusion-6">
                Repository von Docuvate
              </a>
              , dort steht auch die Liste der Trainingsquellen mit Lizenzen.
            </>
          ),
        },
      ],
    },
  ],
  rays: {
    label:
      'Ein Dokument tritt als Strahl in ein Prisma ein und wird in vier Blickwinkel zerlegt: Bedeutung, Kontext, Layout und Form',
    document: 'Dokument',
    views: ['Bedeutung', 'Kontext', 'Layout', 'Form'],
  },
  network: {
    label:
      'Aufbau: 78 Merkmale und 6 gelernte Ähnlichkeiten je Stelle laufen durch eine Schicht mit 48 Einheiten zu einem Wert. Zusammen mit dem Wert für „nicht im Dokument“ ergibt Softmax die Wahrscheinlichkeiten.',
    everyPlace: 'für jede Stelle, immer dieselben Gewichte',
    features: '78 Merkmale',
    featuresSub: 'Form, Ort, Beispiele',
    similar: '6 Ähnlichkeiten',
    similarSub: 'gelernt aus Text',
    units: '48 Einheiten',
    field: '13 Merkmale',
    fieldSub: 'des Felds',
  },
  example: {
    field: 'Gesuchtes Feld',
    confirmed: 'Eine frühere Rechnung ist bestätigt',
    none: 'nicht im Dokument (∅)',
    decision: 'Entscheidung:',

    decisions: { accept: 'übernommen', review: 'Vorschlag', open: 'bleibt offen' },
    reasons: {
      accept: (confidence, limit) => `Sicherheit ${confidence}, Grenze ${limit}`,
      review: (confidence, limit) => `Sicherheit ${confidence}, unter der Grenze ${limit}`,
      open: () => '„nicht im Dokument“ liegt vorn',
    },
  },
};
