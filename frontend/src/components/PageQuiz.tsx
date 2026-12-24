import { Collapse } from 'antd'

export type QuizItem = { question: string; answer: React.ReactNode }

/**
 * 站内自测：每页底部的 3 个问题，答案默认折叠。
 * 规则见 docs/TEACHING_SPEC.md T-R10：答案不提前出现在 DOM 可读文本里。
 */
export default function PageQuiz({ title, items }: { title: string; items: QuizItem[] }) {
  return (
    <section className="page-quiz" aria-labelledby={`quiz-${title}`}>
      <div className="panel-label" id={`quiz-${title}`}>站内自测 · {title}</div>
      <Collapse
        ghost
        items={items.map((item, index) => ({
          key: String(index),
          label: `${index + 1}. ${item.question}`,
          children: <div className="page-quiz-answer">{item.answer}</div>,
        }))}
      />
    </section>
  )
}
