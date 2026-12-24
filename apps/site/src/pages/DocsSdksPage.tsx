// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { CodeBlock } from '../components/CodeBlock';
import { DocsHeading } from '../components/DocsHeading';
import { DocsPageHeader } from '../components/DocsPageHeader';
import { DocsPageLayout } from '../components/DocsPageLayout';
import { useLocale } from '../context/LocaleContext';
import { RichText } from '../lib/richText';
import type { SdkPackageContent } from '../content/types';

function SdkSection({ pkg }: { pkg: SdkPackageContent }) {
  return (
    <>
      <DocsHeading as="h2" id={pkg.id}>
        {pkg.heading}
      </DocsHeading>
      <h3 className="sdk-install-heading">{pkg.installHeading}</h3>
      <p>
        <RichText text={pkg.installBody} />
      </p>
      <CodeBlock
        code={pkg.installSnippet}
        filename={pkg.installSnippetLanguage === 'yaml' ? 'pubspec.yaml' : undefined}
      />
      <p>
        <RichText text={pkg.auth} />
      </p>
      {pkg.examples.map((ex) => (
        <CodeBlock
          key={ex.title}
          title={ex.title}
          code={ex.code}
          filename={ex.language === 'dart' ? 'lib/docuvate_client.dart' : 'src/docuvate.ts'}
        />
      ))}
    </>
  );
}

export function DocsSdksPage() {
  const { content } = useLocale();
  const { sdks } = content;

  return (
    <DocsPageLayout>
      <DocsPageHeader title={sdks.meta.title} lead={sdks.pageLead} />

      <p>
        <RichText text={sdks.introRuntimeSpec} />
      </p>
      <p>
        <RichText text={sdks.introCodegenNote} />
      </p>

      <DocsHeading as="h2" id="service-credentials">
        {sdks.serviceCredentials.heading}
      </DocsHeading>
      <p>{sdks.serviceCredentials.body}</p>
      <ol>
        {sdks.serviceCredentials.steps.map((step) => (
          <li key={step}>
            <RichText text={step} />
          </li>
        ))}
      </ol>

      <SdkSection pkg={sdks.node} />
      <SdkSection pkg={sdks.flutter} />
    </DocsPageLayout>
  );
}
