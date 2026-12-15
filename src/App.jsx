import { useState } from 'react';
import SquadDraft from './components/SquadDraft.jsx';
import DuelTable from './components/DuelTable.jsx';

function App() {
  const [draftedIds, setDraftedIds] = useState(null);

  if (!draftedIds) {
    return <SquadDraft onStartDuel={(ids) => setDraftedIds(ids)} />;
  }

  return (
    <DuelTable
      playerCharIds={draftedIds}
      onBackToDraft={() => setDraftedIds(null)}
    />
  );
}

export default App;
