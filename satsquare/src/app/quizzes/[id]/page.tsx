"use client";

import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { FaCopy, FaPlus, FaTrash } from "react-icons/fa";
import Button from "@/components/Button";
import Loader from "@/components/Loader";
import AdminShell from "@/components/admin/AdminShell";
import { readImage } from "@/components/admin/Fields";
import Modal from "@/components/admin/Modal";
import { tileFor } from "@/components/game/tiles";

interface Question {
  text: string;
  answers: string[];
  correct: number | null;
  image: string;
}

const EMPTY: Question = { text: "", answers: ["", "", "", ""], correct: null, image: "" };

/** First reason why a question cannot be saved. */
function problemOf({ text, answers, correct }: Question) {
  if (!text.trim()) return "has no text";
  if (answers.filter((answer) => answer.trim()).length < 2) return "needs at least two answers";
  if (correct === null || !answers[correct]?.trim()) return "has no right answer";
  return null;
}

/** Empty answers are left out, so the right answer may move up. */
function toPayload({ text, answers, correct, image }: Question) {
  const kept = answers.map((answer, index) => ({ answer: answer.trim(), index })).filter(({ answer }) => answer);
  return {
    question: text.trim(),
    answers: kept.map(({ answer }) => answer),
    solution: kept.findIndex(({ index }) => index === correct),
    image,
  };
}

export default function QuizEditor({ params: { id } }: { params: { id: string } }) {
  const creating = id === "create";
  const router = useRouter();
  const { data: session } = useSession();
  const email = session?.user?.email;

  const [loading, setLoading] = useState(!creating);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [questions, setQuestions] = useState<Question[]>([EMPTY]);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    if (creating) return;
    fetch(`/api/quizzes/${id}`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((quiz) => {
        setName(quiz.subject);
        setPassword(quiz.password);
        if (quiz.questions.length > 0) {
          setQuestions(
            quiz.questions.map((question: any) => ({
              text: question.question,
              answers: [...question.answers, "", "", "", ""].slice(0, Math.max(4, question.answers.length)),
              correct: question.solution,
              image: question.image || "",
            }))
          );
        }
      })
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [creating, id]);

  const question = questions[selected];
  const change = (part: Partial<Question>) =>
    setQuestions((all) => all.map((item, index) => (index === selected ? { ...item, ...part } : item)));

  const insert = (item: Question, at: number) => {
    setQuestions([...questions.slice(0, at), item, ...questions.slice(at)]);
    setSelected(at);
  };

  const save = async () => {
    if (!name.trim() || !password) {
      toast.error("Enter a title and a host password.");
      return;
    }
    const wrong = questions.findIndex(problemOf);
    if (wrong !== -1) {
      setSelected(wrong);
      toast.error(`Question ${wrong + 1} ${problemOf(questions[wrong])}.`);
      return;
    }
    setSaving(true);
    try {
      const body: Record<string, unknown> = { subject: name.trim(), password, questions: questions.map(toPayload) };
      if (creating) {
        const user = await fetch(`/api/users?email=${encodeURIComponent(email ?? "")}`);
        if (!user.ok) throw new Error("Your account could not be loaded. Sign in again.");
        body.utilisateurId = (await user.json()).id;
      }
      const response = await fetch(creating ? "/api/quizzes" : `/api/quizzes/${id}`, {
        method: creating ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error("The quiz could not be saved.");
      toast.success("Quiz saved.");
      router.push("/quizzes");
    } catch (error: any) {
      toast.error(error.message);
      setSaving(false);
    }
  };

  const title = creating ? "New quiz" : "Edit the quiz";
  if (loading || failed) {
    return <AdminShell title={title}>{loading ? <Loader /> : <p>This quiz could not be loaded.</p>}</AdminShell>;
  }

  return (
    <AdminShell
      title={title}
      actions={
        <>
          <Link className="ss-btn ss-btn-ghost on-dark" href="/quizzes">
            Cancel
          </Link>
          {!creating && (
            <Button ghost className="on-dark" onClick={() => setDeleting(true)}>
              Delete
            </Button>
          )}
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </>
      }
    >
      <section className="ss-panel">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="ss-field">
            Title
            <input className="ss-input" value={name} onChange={(event) => setName(event.target.value)} />
          </label>
          <label className="ss-field">
            Host password
            <input
              type="password"
              autoComplete="new-password"
              className="ss-input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
        </div>
      </section>

      <div className="editor">
        <nav className="editor-list" aria-label="Questions">
          <ol>
            {questions.map((item, index) => (
              <li key={index}>
                <button
                  type="button"
                  className="editor-item"
                  aria-current={index === selected}
                  onClick={() => setSelected(index)}
                >
                  <strong>Question {index + 1}</strong>
                  <span>{item.text || "No text yet"}</span>
                </button>
              </li>
            ))}
          </ol>
          <Button ghost className="on-dark" onClick={() => insert(EMPTY, questions.length)}>
            <FaPlus aria-hidden /> Add a question
          </Button>
        </nav>

        <section className="ss-panel">
          <label className="ss-field">
            Question {selected + 1}
            <input
              className="ss-input"
              placeholder="For example, who wrote the bitcoin white paper?"
              value={question.text}
              onChange={(event) => change({ text: event.target.value })}
            />
          </label>

          <fieldset className="editor-answers">
            <legend className="sr-only">Answers</legend>
            {question.answers.map((answer, index) => {
              const { Icon, className } = tileFor(index);
              const right = question.correct === index;
              return (
                <div key={index} className={clsx("editor-answer", className, right && "is-right")}>
                  <div>
                    <Icon />
                    <input
                      className="ss-input"
                      aria-label={`Answer ${index + 1}`}
                      placeholder={index < 2 ? `Answer ${index + 1}` : `Answer ${index + 1}, optional`}
                      value={answer}
                      onChange={(event) =>
                        change({ answers: question.answers.map((old, i) => (i === index ? event.target.value : old)) })
                      }
                    />
                  </div>
                  <label className="ss-check">
                    <input type="radio" name="correct" checked={right} onChange={() => change({ correct: index })} />
                    Right answer
                  </label>
                </div>
              );
            })}
          </fieldset>

          <label className="ss-field">
            Image, optional
            <input
              key={`${selected}-${question.image.length}`}
              type="file"
              accept="image/*"
              onChange={(event) => readImage(event.target.files?.[0], (image) => change({ image }), toast.error)}
            />
          </label>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {question.image && <img className="ss-preview" src={question.image} alt="Preview" />}

          <div className="editor-tools">
            {question.image && (
              <Button ghost onClick={() => change({ image: "" })}>
                Remove the image
              </Button>
            )}
            <Button ghost onClick={() => insert(question, selected + 1)}>
              <FaCopy aria-hidden /> Duplicate
            </Button>
            <Button
              ghost
              disabled={questions.length === 1}
              onClick={() => {
                setQuestions(questions.filter((_, index) => index !== selected));
                setSelected(Math.max(0, selected - 1));
              }}
            >
              <FaTrash aria-hidden /> Remove the question
            </Button>
          </div>
        </section>
      </div>

      {deleting && (
        <Modal
          title="Delete this quiz?"
          submitLabel="Delete"
          danger
          onClose={() => setDeleting(false)}
          onSubmit={async () => {
            const response = await fetch(`/api/quizzes/${id}`, { method: "DELETE" });
            if (!response.ok) throw new Error("The quiz could not be deleted.");
            router.push("/quizzes");
          }}
        >
          <p>
            <strong>{name}</strong> and its questions will be deleted for good.
          </p>
        </Modal>
      )}
    </AdminShell>
  );
}
