[ 自分・パートナーのスマホ / PC ]
       │ (HTTPS / ブラウザカメラAPIでJANコード読取)
       ▼
[ GitHub Pages / Cloudflare Pages ] (静的ホスティング・完全無料)
  └── React (Vite + TypeScript) + Tailwind CSS + Lucide Icons + html5-qrcode
       │
       │ (Firebase SDK / WebSockets リアルタイム通信)
       ▼
[ Google Firebase (Spark 無料プラン) ]
  ├── Firebase Authentication (Googleログイン認証)
  └── Cloud Firestore (NoSQL データベース)
       ├── セキュリティルール (許可された2名のメールアドレスのみRead/Write許可)
       ├── stores (店舗マスタ)
       ├── priceRecords (価格記録・単価・特売履歴)
       └── shoppingList (2人リアルタイム共有買い物リスト)


kaimono-compare/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
├── firestore.rules          # 2名限定アクセス制御ルール
└── src/
    ├── main.tsx             # エントリーポイント
    ├── index.css            # Tailwind CSS 読み込み
    ├── firebase.ts          # Firebase 初期化・設定
    ├── types.ts             # TypeScript 型定義・単価計算ユーティリティ
    ├── components/
    │   └── BarcodeScanner.tsx # カメラJANコード読み取りモーダル
    └── App.tsx              # メインアプリケーション（4画面統合・状態管理）
