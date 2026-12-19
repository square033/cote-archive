// AI가 할 수 있는 작업 목록.
// 프롬프트를 서버에서 만들기 때문에, 외부에서 이 API를 범용 Gemini 프록시로 쓸 수 없다.
// (파일명이 _ 로 시작하면 Vercel이 엔드포인트로 공개하지 않는다)

const CATEGORY_NAMES = {
  dfs: "DFS · BFS · 백트래킹", dnc: "분할 정복", bin: "이진 탐색",
  greedy: "그리디", dp: "다이나믹 프로그래밍", etc: "기타",
};

const text = (v, max) => (typeof v === "string" ? v.slice(0, max) : "");

export const TASKS = {
  classify: {
    maxTokens: 1024,
    valid: ({ title, body }) => !!text(title, 200).trim() && !!text(body, 3000).trim(),
    prompt: ({ title, body }) => `다음 코딩테스트 문제를 아래 6가지 유형 중 정확히 하나로 분류해줘.
유형 id 목록: dfs(DFS/BFS/백트래킹), dnc(분할 정복), bin(이진 탐색), greedy(그리디), dp(다이나믹 프로그래밍), etc(위 5가지에 해당하지 않는 기타 유형)

만약 etc(기타)로 분류된다면, 아래 소분류 중에서도 가장 알맞은 하나를 골라줘.
소분류 id 목록: hash(해시), stackqueue(스택/큐), sort(정렬), heap(힙), bruteforce(완전탐색), graph(그래프), etc(위에 없는 기타)

문제 제목: ${text(title, 200)}
문제 내용:
${text(body, 3000)}

반드시 아래 JSON 형식으로만 응답해. 마크다운이나 다른 텍스트 절대 금지:
{"category":"dfs|dnc|bin|greedy|dp|etc","subCategory":"hash|stackqueue|sort|heap|bruteforce|graph|etc","reason":"분류 이유 한 문장"}`,
  },
  review: {
    maxTokens: 6144, // 코드 리뷰는 응답이 길어서 토큰을 넉넉히
    valid: ({ code }) => !!text(code, 3500).trim(),
    prompt: ({ title, category, body, code }) => `너는 친절하고 꼼꼼한 알고리즘 코드 리뷰어야. 
반드시 다음 규칙을 지켜서 제공된 코드를 분석하고, 아래의 JSON 포맷 규칙을 완벽히 지켜서 응답해줘.

⚠️ [JSON 작성 절대 규칙 - 위반 시 에러 발생]
1. 결과물은 반드시 중괄호 '{'로 시작해서 '}'로 끝나는 순수한 JSON 객체 하나만 반환해.
2. JSON 내부의 Key와 Value 문자열을 감쌀 때만 큰따옴표(")를 사용해.
3. 텍스트 내용 안(Value 내부)에서는 절대 큰따옴표(")를 그대로 쓰지 마. 강조하고 싶은 단어가 있다면 반드시 작은따옴표(')를 사용해. (예: 사용된 '큐' 자료구조)
4. 텍스트 내부에서 줄바꿈이 필요하다면 실제 엔터 키를 치지 말고, 반드시 문장 안에 '\\n' 문자열을 적어줘.

[문제 제목: ${text(title, 200)}]
[유형: ${CATEGORY_NAMES[category] || CATEGORY_NAMES.etc}]
${text(body, 1500)}

[사용자 풀이 코드]
${text(code, 3500)}

[응답할 JSON 포맷 예시 - 이 구조를 그대로 따를 것]
{
  "summary": "풀이 한 줄 요약 (텍스트 안에 쌍따옴표 금지)",
  "algorithm": "사용된 핵심 알고리즘/자료구조",
  "timeComplexity": "O(N)",
  "spaceComplexity": "O(N)",
  "formula": null,
  "steps": [
    {"name": "단계 이름", "desc": "설명 작성 시 쌍따옴표 대신 작은따옴표 사용할 것"}
  ],
  "goodPoints": ["잘한 점 1", "잘한 점 2"],
  "improvements": ["개선 아이디어 1"]
}`,
  },
};
