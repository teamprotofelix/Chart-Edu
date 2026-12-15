// Pure educational calculators; all inputs are hypothetical.
export function calculate(kind, a) {
 if(!Array.isArray(a)||a.some(x=>!Number.isFinite(x)))throw Error("유한한 숫자를 입력하세요.");
 const require=(ok,msg)=>{if(!ok)throw Error(msg);};const [p,q,r,s,t]=a;
 if(kind==="compound"){require(p>=0&&q>=-100&&Number.isInteger(r)&&r>=0&&r<=100&&s>=0,"원금·연말 납입액은 0 이상, 기간은 0~100년 정수, 수익률은 −100% 이상입니다.");let value=p;for(let i=0;i<r;i++)value=value*(1+q/100)+s;const simple=p*(1+r*q/100)+s*(r+q/100*r*(r-1)/2);return [value,simple<0?null:simple,p+s*r];}
 if(kind==="value"){require(p>0&&q!==0&&r!==0,"주가 양수, EPS/BPS 0 제외.");return [q>0?p/q:null,r>0?p/r:null];}
 if(kind==="dcf"){require(p>=0&&q>-100&&r>-100&&q>r&&Number.isInteger(s)&&s>=1&&s<=30,"현금흐름 0 이상, 할인율 > 성장률 > −100%, 기간 1~30년.");let pv=0,cf=p;for(let i=1;i<=s;i++){cf*=1+r/100;pv+=cf/(1+q/100)**i;}const terminal=cf*(1+r/100)/((q-r)/100)/(1+q/100)**s;return [pv,terminal,pv+terminal];}
 if(kind==="expectancy"){require(p>=0&&p<=100&&q>=0&&r>=0&&q+r>0&&s>=0,"승률 0~100%, 이익·손실·비용은 0 이상, 이익+손실 양수.");return [p/100*q-(1-p/100)*r-s,100*(r+s)/(q+r)];}
 if(kind==="recovery"){require(p>0&&q>=0&&q<=100,"원금 양수, 손실률 0~100%.");return [p*(1-q/100),q===100?null:100*q/(100-q)];}
 if(kind==="ma"){require(Number.isInteger(p)&&Number.isInteger(q)&&p>=1&&q>p&&q<=16,"1 ≤ 단기 < 장기 ≤ 16의 정수.");const prices=[100,103,101,104,102,105,103,106,104,107,105,108,106,104,102,100];const sma=n=>prices.map((_,i)=>i<n-1?null:prices.slice(i-n+1,i+1).reduce((a,b)=>a+b,0)/n);return {prices,short:sma(p),long:sma(q)};}
 throw Error("알 수 없는 실험");
}
export const experiments=[
  [
    "compound",
    "복리와 장기투자",
    [
      [
        "초기 원금(원)",
        1000000
      ],
      [
        "연 가정 수익률(%)",
        5
      ],
      [
        "기간(년)",
        10
      ],
      [
        "연말 추가 납입(원)",
        100000
      ]
    ],
    [
      "복리 잔액(원)",
      "단리 가정 잔액(원)",
      "납입 합계(원)"
    ],
    "일정한 연 수익률과 연말 납입, 세금·비용 제외. 단리는 각 납입 원금의 실제 남은 연수에만 이율 적용. 단리 산술 결과가 음수이면 무차입 투자 모형의 범위를 벗어나므로 비교 잔액을 표시하지 않습니다."
  ],
  [
    "value",
    "PER·PBR 가치평가",
    [
      [
        "주가(원)",
        20000
      ],
      [
        "EPS(원)",
        2000
      ],
      [
        "BPS(원)",
        10000
      ]
    ],
    [
      "PER(배)",
      "PBR(배)"
    ],
    "음수 EPS/BPS는 일반적 배수 비교에서 제외. 낮은 배수 자체는 저평가의 증거가 아님."
  ],
  [
    "dcf",
    "DCF 현금흐름 할인",
    [
      [
        "현재 연간 현금흐름(원)",
        1000
      ],
      [
        "할인율(%)",
        10
      ],
      [
        "성장률(%)",
        3
      ],
      [
        "명시 기간(년)",
        5
      ]
    ],
    [
      "명시 기간 현재가치(원)",
      "말기가치 현재가치(원)",
      "합계(원)"
    ],
    "동일 성장률의 영구성장 모형. 현금흐름은 연말 발생, 할인율 > 성장률. 모형 민감도가 크며 기업가치와 주주가치 구분 필요."
  ],
  [
    "expectancy",
    "승률과 손익비",
    [
      [
        "승률(%)",
        40
      ],
      [
        "평균 이익(R)",
        3
      ],
      [
        "평균 손실(R)",
        1
      ],
      [
        "왕복 비용(R)",
        0.1
      ]
    ],
    [
      "거래당 기대값(R)",
      "손익분기 승률(%)"
    ],
    "독립적인 예측이 아닌 가정상 평균. 손익분기 승률이 100%를 넘으면 해당 조건에서 달성 불가."
  ],
  [
    "recovery",
    "손실과 원금 회복",
    [
      [
        "초기 자산(원)",
        1000000
      ],
      [
        "손실률(%)",
        20
      ]
    ],
    [
      "현재 자산(원)",
      "필요 회복수익률(%)"
    ],
    "전액 손실은 기존 자산만으로 회복할 수 없음. 세금·비용 제외."
  ],
  [
    "ma",
    "이동평균 민감도",
    [
      [
        "단기 기간",
        3
      ],
      [
        "장기 기간",
        7
      ]
    ],
    [],
    "동일한 16개 합성 종가로 두 SMA를 계산. 준비 기간은 빈칸이며 미래 데이터 사용 없음."
  ]
];
