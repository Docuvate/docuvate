// SPDX-FileCopyrightText: 2026 Thomas Faust
// SPDX-License-Identifier: LicenseRef-Docuvate-SUL-1.0
import { useEffect, useState } from 'react';

import { getSignUpStatus, type SignUpStatus } from './api';

/** `null` while loading or when the status is unavailable; the server enforces the policy anyway. */
export function useSignUpStatus(): SignUpStatus | null {
  const [status, setStatus] = useState<SignUpStatus | null>(null);

  useEffect(() => {
    void getSignUpStatus()
      .then(setStatus)
      .catch(() => {
        setStatus(null);
      });
  }, []);

  return status;
}
