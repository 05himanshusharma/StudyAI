import time
from transformers import pipeline

generator = pipeline(
    "text-generation",
    model="HuggingFaceTB/SmolLM2-360M-Instruct",
    device=-1
)

def generate_local_text(prompt, max_tokens=200):

    messages = [
        {
            "role": "user",
            "content": prompt
        }
    ]

    start_time = time.perf_counter()

    response = generator(
        messages,
        max_new_tokens=max_tokens,
        do_sample=False
    )

    end_time = time.perf_counter()

    elapsed_time = end_time - start_time

    print(f"Prompt characters: {len(prompt)}")
    print(f"Generation time: {elapsed_time:.2f} seconds")

    return response[0]["generated_text"][-1]["content"]



if __name__ == "__main__":
    answer = generate_local_text(
        "Explain FIFO in data structures."
    )

    print(answer)