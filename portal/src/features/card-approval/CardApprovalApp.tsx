import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { CardItem, NavTab, PrefillQueryData } from './types';
import { useCardApprovalData } from './hooks/useCardApprovalData';
import {
  deleteCardItem,
  emptyCardTrash,
  moveCardItemToTrash,
  restoreCardItemFromTrash,
} from './services/cardRepository';
import { readAndClearPrefillQuery } from './utils/queryParams';
import { BottomNav } from './components/BottomNav';
import { ItemCard } from './components/ItemCard';
import { ItemFormModal } from './components/ItemFormModal';
import { ItemDetailModal } from './components/ItemDetailModal';
import { DashboardView } from './components/DashboardView';
import { SettingsView } from './components/SettingsView';

interface CardApprovalAppProps {
  user: User;
  displayName: string;
  onUnauthorized?: () => void;
}

export function CardApprovalApp({
  user,
  displayName,
  onUnauthorized,
}: CardApprovalAppProps) {
  const [activeTab, setActiveTab] = useState<NavTab>('list');
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [prefillData, setPrefillData] = useState<PrefillQueryData | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isEmptyingTrash, setIsEmptyingTrash] = useState<boolean>(false);

  const {
    items,
    trashItems,
    settings,
    isLoading,
    error,
    myApprovalCount,
    approvedReadyCount,
  } = useCardApprovalData(user.uid, onUnauthorized);

  useEffect(() => {
    const prefill = readAndClearPrefillQuery();
    if (prefill) {
      setPrefillData(prefill);
      setIsFormOpen(true);
    }
  }, []);

  const selectedItem: CardItem | null = useMemo(
    () =>
      items.find((i) => i.id === selectedItemId) ??
      trashItems.find((i) => i.id === selectedItemId) ??
      null,
    [items, trashItems, selectedItemId]
  );

  const listItems = useMemo(() => {
    const filtered = items.filter(
      (i) =>
        i.status === 'pending' ||
        i.status === 'discussing' ||
        i.status === 'rejected'
    );
    return filtered.sort((a, b) => {
      const aNeedsMe = a.status === 'pending' && a.proposerUid !== user.uid ? 1 : 0;
      const bNeedsMe = b.status === 'pending' && b.proposerUid !== user.uid ? 1 : 0;
      return bNeedsMe - aNeedsMe;
    });
  }, [items, user.uid]);

  const approvedItems = useMemo(
    () => items.filter((i) => i.status === 'approved'),
    [items]
  );

  const handleEmptyTrash = async () => {
    if (trashItems.length === 0 || isEmptyingTrash) return;
    if (!window.confirm(`ゴミ箱の${trashItems.length}件をすべて完全に削除しますか？`)) {
      return;
    }
    setIsEmptyingTrash(true);
    try {
      await emptyCardTrash(trashItems.map((i) => i.id));
    } finally {
      setIsEmptyingTrash(false);
    }
  };

  const handleDeletePermanently = async (itemId: string) => {
    if (!window.confirm('このアイテムを完全に削除しますか？')) return;
    await deleteCardItem(itemId);
    if (selectedItemId === itemId) {
      setSelectedItemId(null);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      <main className="flex-1 max-w-5xl w-full min-w-0 mx-auto px-4 py-5 pb-[calc(8rem+env(safe-area-inset-bottom))] space-y-4">
        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="py-12 text-center text-slate-500 text-sm font-medium">
            データを読み込み中...
          </div>
        ) : (
          <>
            {activeTab === 'list' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900">
                    承認待ち・相談一覧（{listItems.length}）
                  </h2>
                </div>
                {listItems.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                    現在、承認待ちや相談中のアイテムはありません。
                  </div>
                ) : (
                  <div className="space-y-3">
                    {listItems.map((item) => (
                      <div key={item.id} className="space-y-1.5">
                        <ItemCard
                          item={item}
                          currentUid={user.uid}
                          settings={settings}
                          onSelect={(target) => setSelectedItemId(target.id)}
                        />
                        <div className="flex justify-end px-1">
                          <button
                            type="button"
                            onClick={() => void moveCardItemToTrash(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ゴミ箱へ</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'approved' && (
              <div className="space-y-3">
                <h2 className="text-base font-bold text-slate-900">
                  購入OK・購入待ち（{approvedItems.length}）
                </h2>
                {approvedItems.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                    購入OKのアイテムはありません。
                  </div>
                ) : (
                  <div className="space-y-3">
                    {approvedItems.map((item) => (
                      <div key={item.id} className="space-y-1.5">
                        <ItemCard
                          item={item}
                          currentUid={user.uid}
                          settings={settings}
                          onSelect={(target) => setSelectedItemId(target.id)}
                        />
                        <div className="flex justify-end px-1">
                          <button
                            type="button"
                            onClick={() => void moveCardItemToTrash(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ゴミ箱へ</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'dashboard' && (
              <DashboardView
                items={items}
                settings={settings}
                onSelectItem={(target) => setSelectedItemId(target.id)}
              />
            )}

            {activeTab === 'settings' && (
              <SettingsView settings={settings} displayName={displayName} />
            )}

            {activeTab === 'trash' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      ゴミ箱（{trashItems.length}）
                    </h2>
                    <p className="text-xs text-slate-500">
                      ゴミ箱に入れたアイテムは7日経過すると自動で削除されます。
                    </p>
                  </div>
                  {trashItems.length > 0 && (
                    <button
                      type="button"
                      disabled={isEmptyingTrash}
                      onClick={() => void handleEmptyTrash()}
                      className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold shrink-0"
                    >
                      {isEmptyingTrash ? '削除中...' : '空にする'}
                    </button>
                  )}
                </div>

                {trashItems.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    ゴミ箱は空です。
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {trashItems.map((item) => (
                      <li
                        key={item.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="font-bold text-sm text-slate-900 break-words">
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-600">
                            ¥{item.price.toLocaleString('ja-JP')} • {item.category} • 提案: {item.proposerName || 'メンバー'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void restoreCardItemFromTrash(item.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>復元</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeletePermanently(item.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                          >
                            完全削除
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}
      </main>

      <button
        type="button"
        onClick={() => {
          setPrefillData(null);
          setIsFormOpen(true);
        }}
        aria-label="新規購入登録"
        className="fixed right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 inline-flex items-center gap-1.5 px-4 py-3 rounded-full bg-pink-600 hover:bg-pink-700 text-white font-bold text-sm shadow-lg"
      >
        <Plus className="w-5 h-5" />
        <span>登録</span>
      </button>

      <BottomNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        myApprovalCount={myApprovalCount}
        approvedReadyCount={approvedReadyCount}
        trashCount={trashItems.length}
      />

      {isFormOpen && (
        <ItemFormModal
          user={user}
          displayName={displayName}
          settings={settings}
          prefill={prefillData}
          onClose={() => {
            setIsFormOpen(false);
            setPrefillData(null);
          }}
          onCreated={(isImmediate) => {
            setIsFormOpen(false);
            setPrefillData(null);
            if (isImmediate) {
              setActiveTab('dashboard');
            }
          }}
        />
      )}

      {selectedItem && (
        <ItemDetailModal
          item={selectedItem}
          user={user}
          displayName={displayName}
          settings={settings}
          onClose={() => setSelectedItemId(null)}
        />
      )}
    </div>
  );
}