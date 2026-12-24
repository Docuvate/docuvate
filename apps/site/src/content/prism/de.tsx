// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { PrismContent } from './types';

export const prismDe: PrismContent = {
  meta: {
    title: 'Prism: Feldwerte auswählen statt erzeugen | Docuvate',
    description:
      'Wie Docuvate Prism Felder aus Dokumenten liest: Aufbau, Mathematik, Ablauf, Ergebnisse und Grenzen des Modells.',
  },
  title: 'Feldwerte auswählen statt erzeugen',
  lead: 'Ein kleines Modell mit rund 527.000 Gewichten liest Schemafelder aus Dokumenten, auf der CPU und immer mit Fundstelle.',
  status: 'Versuch, nicht freigegeben',
  model: 'Modell',
  date: 'Stand 24. Dezember 2026',
  abstractTitle: 'Zusammenfassung',
  abstract:
    'Prism beantwortet die Frage, welche Stelle eines Dokuments den Wert eines Felds enthält. Es schreibt keinen Text, sondern bewertet alle Stellen, die der Form nach passen, und eine zusätzliche Antwort: „nicht im Dokument“. Feldnamen und Beschriftungen vergleicht es über gelernte Projektionen von Zeichenfolgen; bis zu drei bestätigte Werte aus anderen Dokumenten fließen direkt ein. Auf 1.248 Testdokumenten aus zehn Quellen füllt Prism nach drei Beispielen 57 % der Werte richtig aus (bisheriges Modell: 37 %) und 2,4 % falsch (6,2 %). Echte deutsche Haushaltspost war nicht darunter.',
  figureName: 'Abbildung',
  tableName: 'Tabelle',
  sections: [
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
          p: 'Der Name beschreibt die Idee: Ein Dokument geht hinein, und Prism zerlegt jede Stelle in mehrere Blickwinkel, wie ein Prisma einen Lichtstrahl. Alle Texte laufen dabei durch dieselbe feste Kodierung (Abschnitt 3.1), erst die Projektionen danach sind gelernt.',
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
              Beträge, Zahlen und Satzteile. Dieser Schritt entscheidet nur über die Form, nie über
              die Bedeutung. Zu jeder Stelle{' '}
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
              und darüber{' '}
              <i>
                o<sub>i</sub>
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
              <span className="prism-model">prism-fusion-1</span>. „Zu zahlen“ steht nirgends auf
              dem Papier. Ohne Beispiel reicht es für einen Vorschlag, mit einer bestätigten
              früheren Rechnung desselben Absenders wird der Wert übernommen.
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
              Jede Stelle wird durch 45 Zahlen{' '}
              <i>
                m<sub>i</sub>
              </i>{' '}
              beschrieben, dazu kommen vier gelernte Ähnlichkeiten{' '}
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
                'Umgebung',
                '5',
                'ob links und oben Text steht, wie lang er ist, ob er Ziffern enthält',
              ],
              [
                'Rang im Dokument',
                '6',
                'größter und letzter Betrag, frühestes und spätestes Datum, Wiederholungen',
              ],
              ['Feld', '9', 'Feldtyp und direkte Ähnlichkeit des Feldnamens mit Umgebung und Wert'],
              ['Beispiele', '8', 'Ähnlichkeit mit bestätigten Werten: Umgebung, Schreibweise, Ort'],
            ],
          },
          caption: 'Die 45 Merkmale einer Stelle.',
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
              liegen:
            </>
          ),
        },
        {
          formula: 'similarity',
          label:
            'Gelernte Ähnlichkeit des Felds mit Text links, Text oben und dem Wert, sowie das Maximum aus links und oben',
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
                r<sub>i</sub>
              </i>
              ). Ein neues Beispiel wirkt sofort, ohne neues Training:
            </>
          ),
        },
        {
          formula: 'examples',
          label: 'Ähnlichkeit der Umgebung mit den Beispielen und Nähe der Position',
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
              spielt daher keine Rolle. Den Wert der leeren Antwort bestimmen neun Merkmale{' '}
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
            'Netz: Eingabe mit 49 Werten, eine ReLU-Schicht, lineare Ausgabe; eigener Wert für die leere Antwort',
        },
        { p: 'Softmax macht daraus Wahrscheinlichkeiten über alle Antworten:' },
        { formula: 'softmax', label: 'Softmax über alle Stellen und die leere Antwort' },
        {
          p: 'Zusammen sind das 526.745 Gewichte. Die Projektionen werden mit 8 Bit gespeichert, die Modelldatei ist 0,7 MB groß. Zum Rechnen genügt NumPy.',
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
              'Merkmale und Ähnlichkeiten bilden, das Netz auf jede Stelle anwenden und mit Softmax vergleichen.',
              'Die beste Stelle in eine Sicherheit umrechnen und entscheiden: übernehmen, vorschlagen oder offen lassen.',
            ],
          },
        },
        {
          p: 'Trainiert wurde prism-fusion-1 mit 179.462 Fragen aus 6.184 Dokumenten in acht Durchläufen, 1.011 weitere Dokumente dienten zur Prüfung während des Trainings.',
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
              Die höchste Wahrscheinlichkeit einer Stelle, <i>p</i>
              <sup>⋆</sup>, wird mit Platt-Skalierung [2] in eine Sicherheit <i>ĉ</i> umgerechnet,
              die der gemessenen Trefferquote entspricht:
            </>
          ),
        },
        { formula: 'calibration', label: 'Platt-Skalierung mit Alpha 0,966 und Beta 0,042' },
        {
          p: (
            <>
              Ab der Grenze <i>τ</i> wird ein Wert ohne Rückfrage übernommen. Sie stammt aus
              Dokumentquellen, die im Training nicht vorkamen, weil bekannte Quellen ein Modell zu
              sicher aussehen lassen. Für prism-fusion-1 ist <i>τ</i> = 0,918:
            </>
          ),
        },
        { formula: 'decision', label: 'Entscheidung: offen, übernehmen oder vorschlagen' },
        {
          p: 'Ein Feld gilt als bekannt, wenn sein Name einem der 359 trainierten Namen ähnelt (Kosinus ab 0,6). Ein unbekanntes Feld ohne Beispiel wird höchstens vorgeschlagen, nie ausgefüllt.',
        },
      ],
    },
    {
      id: 'ergebnisse',
      heading: 'Ergebnisse',
      blocks: [
        {
          p: 'Getestet wurde auf 1.248 Dokumenten aus zehn Quellen, mit drei bestätigten Beispielen je Feld. Gezählt sind Werte, die ohne Zutun eines Menschen ausgefüllt würden.',
        },
        {
          table: {
            head: ['Modell', 'Richtig ausgefüllt', 'Falsch ausgefüllt'],
            numeric: [1, 2],
            rows: [
              ['Bisheriges Modell', '37 %', '6,2 %'],
              ['Prism', '57 %', '2,4 %'],
            ],
          },
          caption: 'Mittel über zehn Quellen, drei Beispiele je Feld.',
        },
        {
          p: 'Eine Probe kam erst nach dem Training dazu: 260 echte portugiesische Kassenbelege.',
        },
        {
          table: {
            head: ['Modell', 'Richtig ausgefüllt', 'Falsch ausgefüllt'],
            numeric: [1, 2],
            rows: [
              ['Bisheriges Modell', '32 %', '10,9 %'],
              ['Prism', '51 %', '1,9 %'],
            ],
          },
          caption: 'Portugiesische Kassenbelege, drei Beispiele je Feld.',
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
              <strong>Keine echte deutsche Haushaltspost.</strong> Eine offene Sammlung fehlt. Die
              deutschen Testseiten sind erzeugt oder Musterrechnungen.
            </>,
            <>
              <strong>Verglichen wird Modell gegen Modell.</strong> In Docuvate folgt auf das
              bisherige Modell noch eine Suche nach der Beschriftung. Sie ist hier nicht enthalten.
            </>,
            <>
              <strong>Nur was als Stelle erkannt wird, ist wählbar.</strong> Werte über mehrere
              Zeilen, etwa Adressen, findet Prism nicht.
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
              <a href="https://github.com/Docuvate/docuvate/tree/main/apps/worker/models/prism/prism-fusion-1">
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
      'Aufbau: 45 Merkmale und 4 gelernte Ähnlichkeiten je Stelle laufen durch eine Schicht mit 48 Einheiten zu einem Wert. Zusammen mit dem Wert für „nicht im Dokument“ ergibt Softmax die Wahrscheinlichkeiten.',
    everyPlace: 'für jede Stelle, immer dieselben Gewichte',
    features: '45 Merkmale',
    featuresSub: 'Form, Ort, Beispiele',
    similar: '4 Ähnlichkeiten',
    similarSub: 'gelernt aus Text',
    units: '48 Einheiten',
    field: '9 Merkmale',
    fieldSub: 'des Felds',
  },
  example: {
    field: 'Gesuchtes Feld',
    confirmed: 'Eine frühere Rechnung ist bestätigt',
    none: 'nicht im Dokument (∅)',
    decision: 'Entscheidung:',
    placeNames: { 11: '72,00 € (Abschlag)', 13: '72,00 € (Netto)' },
    decisions: { accept: 'übernommen', review: 'Vorschlag', open: 'bleibt offen' },
    reasons: {
      accept: (confidence) => `Sicherheit ${confidence}, Grenze 0,918`,
      review: (confidence) => `Sicherheit ${confidence}, unter der Grenze 0,918`,
      open: () => '„nicht im Dokument“ liegt vorn',
    },
  },
};
