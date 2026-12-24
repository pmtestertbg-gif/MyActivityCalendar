import { useState } from 'react';
import { backupName, makeBackup } from '../backup';
import { downloadBlob } from '../export/download';
import type { Store } from './useStore';

export type Msg = { e?: boolean; t: string } | null;

/** Wspólny stan interfejsu kopii zapasowej (używany w Ustawieniach i w przypomnieniu). */
export function useBackupUi(store: Store, todayKey: string) {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState<Msg>(null);

  const create = () => {
    const json = JSON.stringify(makeBackup(store.data), null, 1);
    const name = backupName();
    setText(json);
    downloadBlob(name, new Blob([json], { type: 'application/json' }));
    store.setAuto({ f: store.data.auto.f, last: todayKey });
    setMsg({ t: `Kopia przygotowana: ${name} (${store.data.acts.length} aktywności). Rozpoczęto pobieranie pliku – sprawdź folder pobranych. Jeśli przeglądarka zablokowała pobieranie, skopiuj kopię z pola poniżej i zapisz ją ręcznie.` });
  };

  return { text, setText, msg, setMsg, create };
}
