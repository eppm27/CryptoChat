import React from "react";
import { useNavigate } from "react-router-dom";
import promptList from "../components/PromptList";

export default function CreateQuickStartPrompts() {
  const navigate = useNavigate();

  const promptClicked = (inputPrompt) => {
    navigate("/chat/new", {
      state: {
        isNewChat: true,
        initialPrompt: inputPrompt,
      },
    });
  };

  let chosenPrompts = [];
  let dupPrompts = [...promptList];

  for (let i = 0; i < 3; i++) {
    if (dupPrompts.length === 0) break;

    let prompt = dupPrompts.splice(
      Math.floor(Math.random() * dupPrompts.length),
      1
    )[0];

    if (!chosenPrompts.includes(prompt)) {
      chosenPrompts.push(prompt);
    } else {
      i--;
    }
  }

  return (
    <div className="flex flex-col gap-1">
      {chosenPrompts.map((prompt, index) => (
        <button
          key={index}
          type="button"
          data-testid="quick-start-prompt"
          className="px-2 py-1.5 text-left text-cream hover:bg-selected hover:text-amber"
          onClick={() => promptClicked(prompt)}
        >
          &gt; {prompt}
        </button>
      ))}
    </div>
  );
}
