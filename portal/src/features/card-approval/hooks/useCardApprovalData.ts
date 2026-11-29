import { useEffect, useMemo, useState } from 'react';
import {
  deleteCardItem,
  subscribeCardItems,
  subscribeCardSettings,
} from '../services/cardRepository';
import {
  DEFAULT_CARD_SETTINGS,
  type CardItem,
  type CardSettings,
} from '../types';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function useCardApprovalData(currentUid: string, onUnauthorized?: () => void) {
  const [items, setItems] = useState<CardItem[]>([]);
  const [settings, setSettings] = useState<CardSettings>(DEFAULT_CARD_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    let itemsLoaded = false;
    let settingsLoaded = false;

    const checkDone = () => {
      if (itemsLoaded && settingsLoaded) {
        setIsLoading(false);
      }
    };

    const handleError = (err: Error) => {
      console.error('card-approval Firestore error:', err);
      if (err.message.includes('permission-denied') || err.message.includes('Missing or insufficient permissions')) {
        onUnauthorized?.();
        return;
      }
      setError('データの読み込み中にエラーが発生しました。');
      setIsLoading(false);
    };

    const unsubItems = subscribeCardItems(
      (data) => {
        setItems(data);
        itemsLoaded = true;
        checkDone();
      },
      handleError
    );

    const unsubSettings = subscribeCardSettings(
      (data) => {
        setSettings(data);
        settingsLoaded = true;
        checkDone();
      },
      handleError
    );

    return () => {
      unsubItems();
      unsubSettings();
    };
  }, [onUnauthorized]);

  // ゴミ箱から7日経過したアイテムを自動削除
  useEffect(() => {
    if (items.length === 0) return;
    const nowMs = Date.now();
    items.forEach((item) => {
      if (item.trashedAt) {
        const trashedMs = new Date(item.trashedAt).getTime();
        if (!Number.isNaN(trashedMs) && nowMs - trashedMs > SEVEN_DAYS_MS) {
          deleteCardItem(item.id).catch((err) => {
            console.error('Auto delete expired trash card item failed:', err);
          });
        }
      }
    });
  }, [items]);

  const activeItems = useMemo(
    () => items.filter((item) => !item.trashedAt),
    [items]
  );

  const trashItems = useMemo(
    () =>
      items
        .filter((item) => Boolean(item.trashedAt))
        .sort((a, b) => (b.trashedAt || '').localeCompare(a.trashedAt || '')),
    [items]
  );

  const myApprovalCount = useMemo(
    () =>
      activeItems.filter(
        (item) => item.status === 'pending' && item.proposerUid !== currentUid
      ).length,
    [activeItems, currentUid]
  );

  const approvedReadyCount = useMemo(
    () => activeItems.filter((item) => item.status === 'approved').length,
    [activeItems]
  );

  return {
    items: activeItems,
    trashItems,
    settings,
    isLoading,
    error,
    myApprovalCount,
    approvedReadyCount,
  };
}