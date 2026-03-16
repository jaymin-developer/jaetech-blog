export const categoryLabels: Record<string, string> = {
  'stocks-etf': '주식/ETF 투자',
  'real-estate': '부동산',
  'saving': '절약/재무관리',
  'economy-news': '경제 뉴스 해설',
  'tax': '세금/연말정산',
  'subsidy': '지원금',
}

export const categoryOrder = ['stocks-etf', 'real-estate', 'saving', 'economy-news', 'tax', 'subsidy'] as const
export type CategoryId = typeof categoryOrder[number]
