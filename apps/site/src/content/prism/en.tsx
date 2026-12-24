// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { PrismContent } from './types';

export const prismEn: PrismContent = {
  meta: {
    title: 'Prism: selecting field values instead of generating them | Docuvate',
    description:
      'How Docuvate Prism reads fields from documents: structure, mathematics, procedure, results and limits of the model.',
  },
  title: 'Selecting field values instead of generating them',
  lead: 'A small model with about 527,000 weights reads schema fields from documents, on the CPU and always with the place it found them.',
  status: 'Experiment, not released',
  model: 'Model',
  date: 'As of 24 December 2026',
  abstractTitle: 'Abstract',
  abstract:
    'Prism answers the question which place in a document holds the value of a field. It writes no text. Instead it scores every place whose form fits, plus one extra answer: “not in the document”. It compares field names and labels through learned projections of character sequences, and up to three confirmed values from other documents count directly. On 1,248 test documents from ten sources, Prism fills in 57% of the values correctly after three examples (current model: 37%) and 2.4% wrongly (6.2%). Real German household mail was not part of the test.',
  figureName: 'Figure',
  tableName: 'Table',
  sections: [
    {
      id: 'task',
      heading: 'Task',
      blocks: [
        {
          p: (
            <>
              Given are a document and a field <i>f</i> with a name, an optional description and a
              type (date, amount, number or text). Wanted is the place where the value stands. A
              language model would generate the value as text and could make something up. Prism
              picks from a finite set of places. Every answer therefore has a page and a position,
              and “not in the document” is an answer like any other.
            </>
          ),
        },
        {
          p: 'The name describes the idea: a document goes in, and Prism splits each place into several views, as a prism splits a ray of light. All texts pass through the same fixed encoding (section 3.1); only the projections after it are learned.',
        },
        {
          figure: 'rays',
          caption:
            'Four views of the same place: what does the label mean, what stands next to it, where is the value, how is it written? Prism does not look at the image of the page itself.',
        },
        {
          figure: 'network',
          caption:
            'Structure. A small network scores each place on its own, and the field itself gives the score for “not in the document”. Softmax lets all answers compete.',
        },
      ],
    },
    {
      id: 'places',
      heading: 'Possible places',
      blocks: [
        {
          p: (
            <>
              The words and their positions give a list <i>A</i> of all dates, amounts, numbers and
              phrases. This step decides on form only, never on meaning. Each place{' '}
              <i>
                a<sub>i</sub>
              </i>{' '}
              has its text{' '}
              <i>
                v<sub>i</sub>
              </i>
              , the words to its left{' '}
              <i>
                l<sub>i</sub>
              </i>{' '}
              and the words above it{' '}
              <i>
                o<sub>i</sub>
              </i>
              . The choice is between the kinds <i>K</i> that fit the type of the field, and the
              empty answer ∅:
            </>
          ),
        },
        {
          formula: 'answers',
          label:
            'Set of answers: all places whose kind fits the type of the field, and the empty answer',
        },
        {
          figure: 'example',
          caption: (
            <>
              To try out: an invented invoice and what{' '}
              <span className="prism-model">prism-fusion-1</span> really answers. “To pay” is
              nowhere on the paper. Without an example the field stays open; with one confirmed
              earlier invoice from the same sender the value is accepted. The invoice has no
              customer number either: there Prism suggests a wrong value, which is why a person
              decides on suggestions.
            </>
          ),
        },
      ],
    },
    {
      id: 'features',
      heading: 'Features',
      blocks: [
        {
          p: (
            <>
              Each place is described by 45 numbers{' '}
              <i>
                m<sub>i</sub>
              </i>
              , plus four learned similarities{' '}
              <i>
                s<sub>i</sub>
              </i>
              .
            </>
          ),
        },
        {
          table: {
            head: ['Group', 'Count', 'What it describes'],
            numeric: [1],
            rows: [
              [
                'Form',
                '9',
                'kind of place, currency sign, length, number of words, share of digits and capitals',
              ],
              [
                'Location',
                '8',
                'position, width, relative type height, column, line, first and last page',
              ],
              [
                'Surroundings',
                '5',
                'whether there is text to the left and above, how long it is, whether it has digits',
              ],
              [
                'Rank in the document',
                '6',
                'largest and last amount, earliest and latest date, repetitions',
              ],
              [
                'Field',
                '9',
                'type of the field and direct similarity of its name with surroundings and value',
              ],
              [
                'Examples',
                '8',
                'similarity with confirmed values: surroundings, spelling, location',
              ],
            ],
          },
          caption: 'The 45 features of a place.',
        },
        { h3: 'Text as character sequences', id: 'character-sequences' },
        {
          p: (
            <>
              Texts are lowercased, digits are replaced by 0, and the result is split into all
              sequences <i>G</i> of three to five characters. A hash function <i>h</i> (BLAKE2b)
              spreads them over 4,096 slots [1]. Prism therefore needs no dictionary and copes with
              typing errors, compounds and new words:
            </>
          ),
        },
        { formula: 'hash', label: 'Normalised vector of the hashed character sequences of a text' },
        { h3: 'Learned similarity', id: 'similarity' },
        {
          p: (
            <>
              “Payable by” and “Due date” share hardly any characters. Four learned matrices{' '}
              <i>Q</i>, <i>C</i>,{' '}
              <i>
                Q<sub>v</sub>
              </i>
              , <i>V</i> ∈ ℝ<sup>4096×32</sup> therefore map field name, surroundings and value into
              a space with 32 dimensions, in which labels of the same meaning lie close together:
            </>
          ),
        },
        {
          formula: 'similarity',
          label:
            'Learned similarity of the field with the text to the left, the text above and the value, and the maximum of left and above',
        },
        { h3: 'Confirmed examples', id: 'examples' },
        {
          p: (
            <>
              If a person has confirmed the value of the field in other documents, Prism compares
              each place with up to three such examples <i>j</i>: whether the label is the same (
              <i>
                e<sub>i</sub>
              </i>
              ), whether the value is written alike, and whether it stands at a similar position{' '}
              <i>π</i> (
              <i>
                r<sub>i</sub>
              </i>
              ). A new example counts at once, without new training:
            </>
          ),
        },
        {
          formula: 'examples',
          label: 'Similarity of the surroundings with the examples, and closeness of the position',
        },
      ],
    },
    {
      id: 'network',
      heading: 'Network',
      blocks: [
        {
          p: (
            <>
              Features and similarities pass through a single hidden layer with 48 units. The same
              weights apply to every place, so the order of the places does not matter. The score of
              the empty answer comes from nine features{' '}
              <i>
                n<sub>f</sub>
              </i>{' '}
              of the field, such as the number of places and the best similarity:
            </>
          ),
        },
        {
          formula: 'network',
          label:
            'Network: input of 49 values, one ReLU layer, linear output; a score of its own for the empty answer',
        },
        { p: 'Softmax turns the scores into probabilities over all answers:' },
        { formula: 'softmax', label: 'Softmax over all places and the empty answer' },
        {
          p: 'Together these are 526,745 weights. The projections are stored with 8 bits, and the model file is 0.7 MB. NumPy is enough to run it.',
        },
      ],
    },
    {
      id: 'training',
      heading: 'Procedure and training',
      blocks: [
        {
          p: 'This is how Prism reads the fields of a document. Text, positions and features that do not depend on the field are computed only once:',
        },
        {
          algorithm: {
            title: 'Algorithm 1: reading the fields of a document',
            steps: [
              <>
                Form all places <i>A</i> from the words of the document and compute their fixed
                features.
              </>,
              'For each field, look up as many as three confirmed values from other documents.',
              <>
                For each field, select the fitting places{' '}
                <i>
                  A<sub>f</sub>
                </i>
                . If there are none, the field stays open.
              </>,
              'Form features and similarities, apply the network to each place and compare with softmax.',
              'Turn the best place into a confidence and decide: accept, suggest or leave open.',
            ],
          },
        },
        {
          p: 'prism-fusion-1 was trained with 179,462 questions from 6,184 documents in eight passes; 1,011 more documents served as a check during training.',
        },
      ],
    },
    {
      id: 'decision',
      heading: 'Confidence and decision',
      blocks: [
        {
          p: (
            <>
              The highest probability of a place, <i>p</i>
              <sup>⋆</sup>, is turned by Platt scaling [2] into a confidence <i>ĉ</i> that matches
              the measured hit rate:
            </>
          ),
        },
        { formula: 'calibration', label: 'Platt scaling with alpha 0.966 and beta 0.042' },
        {
          p: (
            <>
              From the limit <i>τ</i> on, a value is accepted without asking. The limit comes from
              document sources that were not part of the training, because known sources make a
              model look too certain. For prism-fusion-1, <i>τ</i> = 0.918:
            </>
          ),
        },
        { formula: 'decision', label: 'Decision: open, accept or suggest' },
        {
          p: 'A field counts as familiar if its name resembles one of the 359 trained names (cosine of 0.6 or more). An unfamiliar field without an example is suggested at most, never filled in.',
        },
      ],
    },
    {
      id: 'results',
      heading: 'Results',
      blocks: [
        {
          p: 'The test used 1,248 documents from ten sources, with three confirmed examples per field. Counted are values that would be filled in without a person.',
        },
        {
          table: {
            head: ['Model', 'Filled in correctly', 'Filled in wrongly'],
            numeric: [1, 2],
            rows: [
              ['Current model', '37%', '6.2%'],
              ['Prism', '57%', '2.4%'],
            ],
          },
          caption: 'Average over ten sources, three examples per field.',
        },
        { p: 'One sample was added only after training: 260 real Portuguese till receipts.' },
        {
          table: {
            head: ['Model', 'Filled in correctly', 'Filled in wrongly'],
            numeric: [1, 2],
            rows: [
              ['Current model', '32%', '10.9%'],
              ['Prism', '51%', '1.9%'],
            ],
          },
          caption: 'Portuguese till receipts, three examples per field.',
        },
      ],
    },
    {
      id: 'limits',
      heading: 'Limits',
      blocks: [
        {
          list: [
            <>
              <strong>No real German household mail.</strong> There is no open collection. The
              German test pages are generated or sample invoices.
            </>,
            <>
              <strong>Model is compared with model.</strong> In Docuvate the current model is
              followed by a search for the label. That search is not included here.
            </>,
            <>
              <strong>Only what is recognised as a place can be picked.</strong> Prism does not find
              values that span several lines, such as addresses.
            </>,
            <strong>ARM has not been measured.</strong>,
          ],
        },
      ],
    },
    {
      id: 'references',
      heading: 'References',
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
              Code and weights are public in the{' '}
              <a href="https://github.com/Docuvate/docuvate/tree/main/apps/worker/models/prism/prism-fusion-1">
                Docuvate repository
              </a>
              , together with the list of training sources and their licences.
            </>
          ),
        },
      ],
    },
  ],
  rays: {
    label:
      'A document enters a prism as a ray and is split into four views: meaning, context, layout and form',
    document: 'Document',
    views: ['Meaning', 'Context', 'Layout', 'Form'],
  },
  network: {
    label:
      'Structure: 45 features and 4 learned similarities per place pass through a layer with 48 units and give one score. Together with the score for “not in the document”, softmax gives the probabilities.',
    everyPlace: 'for every place, always the same weights',
    features: '45 features',
    featuresSub: 'form, location, examples',
    similar: '4 similarities',
    similarSub: 'learned from text',
    units: '48 units',
    field: '9 features',
    fieldSub: 'of the field',
  },
  example: {
    field: 'Field to read',
    confirmed: 'An earlier invoice is confirmed',
    none: 'not in the document (∅)',
    decision: 'Decision:',
    placeNames: { 11: '€72.00 (instalment)', 13: '€72.00 (net)' },
    decisions: { accept: 'accepted', review: 'suggestion', open: 'stays open' },
    reasons: {
      accept: (confidence) => `confidence ${confidence}, limit 0.918`,
      review: (confidence) => `confidence ${confidence}, below the limit 0.918`,
      open: () => '“not in the document” leads',
    },
  },
};
