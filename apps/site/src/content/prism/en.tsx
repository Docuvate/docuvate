// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import type { PrismContent } from './types';

export const prismEn: PrismContent = {
  meta: {
    title: 'Prism 6: selecting field values instead of generating them | Docuvate',
    description:
      'How Docuvate Prism 6 reads fields from documents: explained in short, then structure, mathematics, results and limits.',
  },
  title: 'Selecting field values instead of generating them',
  lead: 'A small model with about 528,500 weights reads schema fields from documents, on the CPU and always with the place it found them.',
  status: 'Experiment, not released',
  model: 'Model',
  date: 'As of 25 December 2026',
  abstractTitle: 'Abstract',
  abstract:
    'Prism answers the question which place in a document holds the value of a field. It writes no text. Instead it scores every place whose form fits, plus one extra answer: “not in the document”. It compares field names and labels through learned projections of character sequences, and up to three confirmed values from other documents count directly. Prism 6 also lays pages of the same layout over each other and checks which amounts add up. On documents from 29 sources that the model asked did not know, it fills in 82.3% of the values correctly after three examples (current model: 60.4%) and 2.0% wrongly (7.3%). These sources had already been used during development, so an independent test is still to come. Real German household mail was not among them.',
  figureName: 'Figure',
  tableName: 'Table',
  sections: [
    {
      id: 'short',
      heading: 'In short',
      blocks: [
        {
          p: 'An invoice has many numbers on it, but only one is the amount you have to pay. For each field you have set up in Docuvate, Prism finds the matching place in the document. It writes nothing itself but points to something that is there. You can check every answer at a glance.',
        },
        {
          p: 'The more values you confirm, the better it gets: once Prism has seen an invoice from a sender, it usually finds the values on the next one with confidence. This happens at once and only in your Docuvate. Prism is small enough for an ordinary computer without a graphics card and sends nothing to outside services.',
        },
        { h3: 'New in Prism 6', id: 'new' },
        {
          list: [
            <>
              <strong>Values over several lines.</strong> Prism can now also pick text that runs
              over up to three lines, such as an address.
            </>,
            <>
              <strong>Longer tables get in the way less.</strong> Prism lays the new document over
              the confirmed one. If the total moves down because more items stand above it, that is
              where Prism looks.
            </>,
            <>
              <strong>Amounts that belong together.</strong> Net amount and tax should add up to the
              total. Prism uses this as a hint but never calculates a value itself.
            </>,
            <>
              <strong>Slanted scans and photos</strong> are laid straight for reading. The place
              shown to you stays where it is on your page.
            </>,
          ],
        },
        { h3: 'Trying it out', id: 'try' },
        {
          p: (
            <>
              Prism 6 is an experiment and not released yet. Administrators turn it on under{' '}
              <strong>Administration → ML-Pipeline</strong> with <strong>Ausprobieren</strong> next
              to prism-fusion-6. The current model keeps working, and Prism adds suggestions to new
              documents. Only what you accept is saved.
            </>
          ),
        },
        {
          p: 'The following sections explain how this works in detail, what we measured and where the limits are.',
        },
      ],
    },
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
          p: 'The name describes the idea: a document goes in, and Prism splits each place into several views, as a prism splits a ray of light. All texts pass through the same fixed encoding (section 4.1); only the projections after it are learned.',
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
              phrases, plus beginnings and ends of longer phrases and text over up to three lines.
              Slanted pages are laid straight first. This step decides on form only, never on
              meaning. Each place{' '}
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
              the words above it{' '}
              <i>
                o<sub>i</sub>
              </i>
              , the words to its right{' '}
              <i>
                r<sub>i</sub>
              </i>{' '}
              and the head of its table column{' '}
              <i>
                h<sub>i</sub>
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
              <span className="prism-model">prism-fusion-6</span> really answers, asked for one
              field at a time. “To pay” is nowhere on the paper. Without an example it is enough for
              a suggestion; with one confirmed earlier invoice from the same sender the value is
              accepted. For the invoice number Prism is wrong without an example, and the paper has
              no customer number at all. That is why a person decides on suggestions.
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
              Each place is described by 78 numbers{' '}
              <i>
                m<sub>i</sub>
              </i>
              , plus six learned similarities{' '}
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
                'Extent',
                '4',
                'whether the place is a whole phrase or a part of one, number of lines',
              ],
              [
                'Surroundings',
                '8',
                'whether there is text to the left, right, above and in the column head, its length and digits, whether the place itself serves as a label',
              ],
              [
                'Rank in the document',
                '6',
                'largest and last amount, earliest and latest date, repetitions',
              ],
              [
                'Sums',
                '4',
                'whether the amount adds up with others on the page, such as net and tax',
              ],
              [
                'Field',
                '18',
                'type of the field, direct similarity of its name and description with surroundings and value',
              ],
              [
                'Example values',
                '4',
                'similarity with example values given in the schema of the field',
              ],
              [
                'Examples',
                '13',
                'similarity with confirmed values: surroundings, spelling, location, page, extent',
              ],
              [
                'Page comparison',
                '4',
                'closeness to the place where the confirmed value should stand on this page',
              ],
            ],
          },
          caption: 'The 78 features of a place.',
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
              a space with 32 dimensions, in which labels of the same meaning lie close together. If
              the field has a description, it counts half as much as the name:
            </>
          ),
        },
        {
          formula: 'similarity',
          label:
            'Learned similarity of the field with the text to the left, above and to the right, with the column head and the value, and the maximum of left and above',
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
                q<sub>i</sub>
              </i>
              ). A new example counts at once, without new training:
            </>
          ),
        },
        {
          formula: 'examples',
          label: 'Similarity of the surroundings with the examples, and closeness of the position',
        },
        { h3: 'Laying pages over each other', id: 'page-comparison' },
        {
          p: (
            <>
              If a longer table stands above the total, the old position is no help. Wordings{' '}
              <i>k</i> that occur exactly once on both pages therefore serve as anchors. Their shift
              tells where the confirmed value has moved. Prism takes their weighted median, in which
              nearby anchors count more:
            </>
          ),
        },
        {
          formula: 'registration',
          label:
            'Expected place: old place plus the weighted median of the shifts of all anchors; the weight falls with distance',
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
              the empty answer comes from 13 features{' '}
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
            'Network: input of 84 values, one ReLU layer, linear output; a score of its own for the empty answer',
        },
        {
          p: 'Without a confirmed example, parts of sentences and text over several lines are rated a little lower. If Docuvate asks for several fields at once, they then compete: when one field clearly claims a place, that place becomes less likely for the others. Softmax turns the scores into probabilities over all answers:',
        },
        { formula: 'softmax', label: 'Softmax over all places and the empty answer' },
        {
          p: 'Together these are 528,500 weights. The projections are stored with 8 bits, and the model file is 0.8 MB. NumPy is enough to run it.',
        },
        { h3: 'Amounts that add up', id: 'sums' },
        {
          p: (
            <>
              From the names of three fields Prism estimates the probability <i>s</i> that the first
              is the sum of the other two, such as total, net and tax. It then rates the
              combinations of their likeliest amounts together. The share <i>ρ</i> of combinations
              that add up by chance dampens the hint:
            </>
          ),
        },
        {
          formula: 'sum',
          label:
            'Joint probability of three amounts: product of the single ones, raised if a plus b equals c',
        },
        {
          p: 'If no combination adds up, everything stays as it was. Prism never fills in a calculated value.',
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
              'Form features and similarities and apply the network to each place.',
              'Settle all fields together, compare with softmax and take sums into account.',
              'Turn the best value into a confidence and decide: accept, suggest or leave open.',
            ],
          },
        },
        {
          p: 'prism-fusion-6 was trained with 341,475 questions from 10,660 documents in six passes; 2,919 more documents served as a check during training.',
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
              If the same value stands in the document several times, for example in the head and
              the footer, its places count together:
            </>
          ),
        },
        {
          formula: 'value',
          label: 'Probability of a value: sum over all places where it stands',
        },
        {
          p: (
            <>
              Platt scaling [2] turns the likeliest value into a confidence <i>ĉ</i> that matches
              the measured hit rate. It also counts how well the place fits all examples in label,
              position and extent (<i>g</i>):
            </>
          ),
        },
        {
          formula: 'calibration',
          label: 'Platt scaling with alpha, beta and gamma from the following table',
        },
        {
          table: {
            head: ['Question', 'α', 'β', 'γ', 'Limit τ'],
            numeric: [1, 2, 3, 4],
            rows: [
              ['Without a confirmed example', '0.985', '0.099', '–', '0.988'],
              ['With an example', '0.714', '0.027', '1.860', '0.840'],
            ],
          },
          caption: 'Settings of prism-fusion-6. The limit is stricter without an example.',
        },
        {
          p: (
            <>
              From the limit <i>τ</i> on, a value is accepted without asking. The limit comes from
              document sources that were not part of the training, because known sources make a
              model look too certain:
            </>
          ),
        },
        { formula: 'decision', label: 'Decision: open, accept or suggest' },
        {
          p: 'A field counts as familiar if its name resembles one of the 869 trained names (cosine of 0.6 or more). An unfamiliar field without an example is suggested at most, never filled in.',
        },
      ],
    },
    {
      id: 'results',
      heading: 'Results',
      blocks: [
        {
          p: 'We measured on documents from 29 sources. Each source was answered by a model that had never seen it in training. Counted are values that would be filled in without a person.',
        },
        {
          table: {
            head: ['Model', 'Filled in correctly', 'Filled in wrongly'],
            numeric: [1, 2],
            rows: [
              ['Current model', '60.4%', '7.3%'],
              ['Prism 6', '82.3%', '2.0%'],
            ],
          },
          caption: 'Average over 29 sources, three confirmed examples per field.',
        },
        {
          p: 'Some of the sources consist of generated pages. On the real documents alone the task is harder:',
        },
        {
          table: {
            head: ['Model', 'Filled in correctly', 'Filled in wrongly'],
            numeric: [1, 2],
            rows: [
              ['Current model', '51.3%', '6.3%'],
              ['Prism 6', '74.1%', '4.0%'],
            ],
          },
          caption: 'Real documents only, three confirmed examples per field.',
        },
        {
          p: 'Without a single example Prism 6 holds back: it fills in 7.6% of the values and is hardly ever wrong (current model: 2.9% correct, 3.6% wrong). The other fields stay open or are only suggested.',
        },
        {
          p: 'On two x86 cores Prism 6 needs a median of 30 ms per document without examples and 110 to 140 ms with three, after the text has been read.',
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
              <strong>No independent test.</strong> All 29 sources had been used in earlier rounds
              of development. A clean verdict needs new documents.
            </>,
            <>
              <strong>No real German household mail.</strong> There is no open collection. The
              German test pages are generated or sample invoices.
            </>,
            <>
              <strong>Model is compared with model.</strong> In Docuvate the current model is
              followed by a search for the label. That search is not included here.
            </>,
            <>
              <strong>Misread stays misread.</strong> If text recognition mixed up a letter, Prism
              takes it over as it is.
            </>,
            <>
              <strong>Forms that never change.</strong> If all documents of a sender look exactly
              the same, the current model can fill in more values.
            </>,
            <>
              <strong>Only marked examples count.</strong> Prism learns from confirmed values whose
              place is known. A value that was only typed in does not help it.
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
              <a href="https://github.com/Docuvate/docuvate/tree/main/apps/worker/models/prism/prism-fusion-6">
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
      'Structure: 78 features and 6 learned similarities per place pass through a layer with 48 units and give one score. Together with the score for “not in the document”, softmax gives the probabilities.',
    everyPlace: 'for every place, always the same weights',
    features: '78 features',
    featuresSub: 'form, location, examples',
    similar: '6 similarities',
    similarSub: 'learned from text',
    units: '48 units',
    field: '13 features',
    fieldSub: 'of the field',
  },
  example: {
    field: 'Field to read',
    confirmed: 'An earlier invoice is confirmed',
    none: 'not in the document (∅)',
    decision: 'Decision:',

    decisions: { accept: 'accepted', review: 'suggestion', open: 'stays open' },
    reasons: {
      accept: (confidence, limit) => `confidence ${confidence}, limit ${limit}`,
      review: (confidence, limit) => `confidence ${confidence}, below the limit ${limit}`,
      open: () => '“not in the document” leads',
    },
  },
};
