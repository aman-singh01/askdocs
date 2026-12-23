# Label these answers

For each one, write `supported` or `unsupported` after its id in `labels.csv`.
`supported` means every claim in the answer is stated in the cited passages. Label before you look at the judge's verdicts.

## q1. Where does the OpenAI model get its secret key from?

**Answer**

The OpenAI model gets its secret key from an environment variable named "OPENAI_API_KEY" [1]. If the key is not found, it raises a ValueError with a message asking to set the environment variable [1].

**Cited passages**

~~~~text
[1] TemplateAPI Usage Guide > Example Implementation: OpenAI API > 2. Implementing API Key Retrieval
```python
@cached_property
def api_key(self):
    key = os.environ.get("OPENAI_API_KEY", None)
    if key is None:
        raise ValueError(
            "API key not found. Please set the OPENAI_API_KEY environment variable."
        )
    return key
```
~~~~

## q2. How do I run the unit tests?

**Answer**

To run the unit tests, use the following command: 
```bash
python -m pytest --showlocals -s -vv -n=auto --ignore=tests/models/test_openvino.py
``` [1]

**Cited passages**

~~~~text
[1] Contributing to LM Evaluation Harness > Testing
We use [pytest](https://docs.pytest.org/en/latest/) for running unit tests. All library unit tests can be run via:

```bash
python -m pytest --showlocals -s -vv -n=auto --ignore=tests/models/test_openvino.py
```
~~~~

## q3. Which linter does the project use?

**Answer**

The project uses [ruff](https://github.com/astral-sh/ruff) for linting [1].

**Cited passages**

~~~~text
[1] Contributing to LM Evaluation Harness > Code Style
LM Evaluation Harness uses [ruff](https://github.com/astral-sh/ruff) for linting via [pre-commit](https://pre-commit.com/).

From the repository root, install the development dependencies and pre-commit with
`pip install -e ".[dev]" pre-commit` or `pip install "lm_eval[dev]" pre-commit`.

Then run `pre-commit install` to enable the Git hooks.
~~~~

## q4. How can I see debug output?

**Answer**

You can see debug output by setting the log level to "DEBUG" using the `setup_logging` function [2] or by setting the environment variable `LMEVAL_LOG_LEVEL` to "DEBUG" [2, 4]. Alternatively, you can use the deprecated `--verbosity` argument [1]. 

Example:
```python
from lm_eval.utils import setup_logging
setup_logging("DEBUG")
```
or 
```python
import os
os.environ["LMEVAL_LOG_LEVEL"] = "DEBUG"
```

**Cited passages**

~~~~text
[1] User Guide > lm-eval run > Logging and Tracking
| Argument | Short | Description |
|----------|-------|-------------|
| `--verbosity` | `-v` | **(Deprecated)** Use `LMEVAL_LOG_LEVEL` env var instead. |
| `--write_out` | `-w` | Print prompts for first few documents (for debugging). |
| `--show_config` | | Display full task configuration after evaluation. |
| `--wandb_args` | | Weights & Biases arguments as `key=val`. E.g., `project=my-project name=run-1`. |
| `--wandb_config_args` | | Additional W&B config arguments. |
| `--hf_hub_log_args` | | HuggingFace Hub logging arguments. See [HF Hub Logging](#huggingface-hub-logging). |

[2] Python API > Logging
Configure logging for debugging:

```python
from lm_eval.utils import setup_logging

# Set log level
setup_logging("DEBUG")  # DEBUG, INFO, WARNING, ERROR

# Or use environment variable
import os
os.environ["LMEVAL_LOG_LEVEL"] = "DEBUG"
```

---
~~~~

## q5. Do I need to sign anything before my pull request is accepted?

**Answer**

Yes, you need to sign a Contributor License Agreement before your pull request is accepted [1].

**Cited passages**

~~~~text
[1] Contributing to LM Evaluation Harness > Contributor License Agreement
We ask that new contributors agree to a Contributor License Agreement affirming that EleutherAI has the rights to use your contribution to our library.
First-time pull requests will have a reply added by @CLAassistant containing instructions for how to confirm this, and we require it before merging your PR.
~~~~

## q6. Where can a newcomer find an easy issue to start with?

**Answer**

A newcomer can find an easy issue to start with by checking the project board at https://github.com/orgs/EleutherAI/projects/25/views/8 or by filtering GitHub Issues with the labels "good first issue" and "help wanted" at https://github.com/EleutherAI/lm-evaluation-harness/issues?q=is%3Aopen+label%3A%22good+first+issue%22+label%3A%22help+wanted%22 [1].

**Cited passages**

~~~~text
[1] Contributing to LM Evaluation Harness > How Can I Get Involved?
To quickly get started, we maintain a list of good first issues, which can be found [on our project board](https://github.com/orgs/EleutherAI/projects/25/views/8) or by [filtering GH Issues](https://github.com/EleutherAI/lm-evaluation-harness/issues?q=is%3Aopen+label%3A%22good+first+issue%22+label%3A%22help+wanted%22). These are typically smaller code changes or self-contained features which can be added without extensive familiarity with library internals, and we recommend new contributors consider taking a stab at one of these first if they are feeling uncertain where to begin.

There are a number of distinct ways to contribute to LM Evaluation Harness, and all are extremely helpful! A sampling of ways to contribute include:
~~~~

## q7. Why is there no space between the prompt and the answer when a chat template is applied?

**Answer**

When `apply_chat_template=True`, the target delimiter is now empty ("") instead of the default whitespace [2][3]. This prevents interference between chat template formatting and the default delimiter system [2]. As a result, there is no space between the prompt and the answer when a chat template is applied, as shown in the example [4].

**Cited passages**

~~~~text
[2] Chat Template Delimiter Handling Update > The Change
- When `apply_chat_template=True`, the target delimiter is now empty ("") instead of the default whitespace
- This prevents interference between chat template formatting and the default delimiter system
- Particularly important for multiple choice tasks where the template itself handles spacing

[3] Chat Template Delimiter Handling Update > Overview
This change modifies how delimiters are handled when applying chat templates in the request construction process for likelihood and multiple-choice based tasks. When `apply_chat_template` is set to `True`, the target delimiter is now set to an empty string instead of using the configured delimiter.

[4] Chat Template Delimiter Handling Update > Example
```text
# Before (with default delimiter " ")
<user>Question: What color is the sky?\nAnswer:<assistant> blue

# After
<user>Question: What color is the sky?\nAnswer:<assistant>blue
```
~~~~

## q8. Can I keep my run settings in a file instead of typing them every time?

**Answer**

Yes, you can keep your run settings in a YAML configuration file [2]. This allows you to define evaluation parameters and set defaults, which can then be overridden with CLI arguments [2]. It is recommended to start simple and use CLI overrides for experiments [3]. You can specify the configuration file using the `--config` argument [4].

**Cited passages**

~~~~text
[2] Configuration Guide > Overview
Instead of passing many CLI arguments, you can define evaluation parameters in a YAML configuration file:

```bash
# Instead of:
lm-eval run --model hf --model_args pretrained=gpt2,dtype=float32 --tasks hellaswag arc_easy --num_fewshot 5 --batch_size 8 --device cuda:0

# Use:
lm-eval run --config eval_config.yaml
```

CLI arguments override config file values, so you can set defaults in a config file and override specific settings:

```bash
lm-eval run --config eval_config.yaml --tasks mmlu --limit 100
```

[3] Configuration Guide > Tips
1. **Start simple**: Begin with minimal config and add options as needed
2. **Use CLI overrides**: Set defaults in config, override with CLI for experiments
3. **Separate concerns**: Create different configs for different model families or task sets
4. **Version control**: Commit config files alongside results for reproducibility
5. **Use comments**: YAML supports `#` comments to document your choices

[4] User Guide > lm-eval run > Configuration File
| Argument | Short | Description |
|----------|-------|-------------|
| `--config` | `-C` | Path to YAML configuration file. CLI arguments override config file values. See [Configuration Files](config_files.md). |
~~~~

## q9. How can I check my setup is correct before starting a long evaluation?

**Answer**

You can check your setup is correct before starting a long evaluation by validating your task configurations [1] or your configuration [2] using the `lm-eval validate` command. For example: 
```bash
lm-eval validate --tasks hellaswag,arc_easy
``` 
or with external tasks:
```bash
lm-eval validate --tasks my_task --include_path /path/to/tasks
```

**Cited passages**

~~~~text
[1] User Guide > lm-eval validate
Validate task configurations before running evaluations.

```bash
lm-eval validate --tasks <task1,task2> [--include_path DIR]
```

[2] Configuration Guide > Validation
Validate your configuration before running:

```bash
# Check that tasks exist
lm-eval validate --tasks hellaswag,arc_easy

# With external tasks
lm-eval validate --tasks my_task --include_path /path/to/tasks
```

---
~~~~

## q10. How is test data leaking into training data detected?

**Answer**

Test data leaking into training data is detected by checking for N-gram overlap between the test and training documents [1]. This is done by building dictionaries of all ngrams and their corresponding evaluation/document ids, and then scanning through sorted files containing training set n-grams to find matches [2]. If a match is found, the corresponding evaluation/document combinations are marked as contaminated [2].

**Cited passages**

~~~~text
[1] Decontamination > Background
Downstream evaluations test model generalization, and are less useful when test set data also exists in the training set, referred to as leakage or contamination.

Filtering your training set against the test set is a good first step, however this isn't always possible, as in the case of a new benchmark or one that wasn't considered prior to model training. When training set filtering isn't possible, it is useful to measure the impact of test set leakage by detecting the contaminated test examples and producing a clean version of the benchmark.

The basis for our decontamination procedure can be found in Appendix C of "Language Models are Few-Shot Learners". OpenAI defined a test document as contaminated if any N-gram overlap existed with any training document. They used a range of N values between 8 and 13 depending on dataset, while we just used 13 for simplicity.

[2] Decontamination > Implementation
Contamination detection can be found in `lm_eval/decontaminate.py` with supporting code in `lm_eval/decontamination/`.

decontaminate.py does the following:

1. Build dictionaries of all ngrams and their corresponding evaluation/document ids.
2. Scan through sorted files containing training set n-grams.
3. If a match is found, the corresponding evaluation/document combinations are marked as contaminated.

`lm_eval/evaluator.py` can then produce a clean version of the benchmark by excluding the results of contaminated documents. For each metric, a clean version will be shown in the results with a "decontaminate" suffix.

This is disabled by default for new tasks, to support decontamination on a task override the "should_decontaminate" and "doc_to_decontamination_query" methods. For more details see the [task guide](task_guide.md).
~~~~

## q11. How do I build the n-gram files for The Pile?

**Answer**

To build the n-gram files for The Pile, follow these steps [1]:
1. Clone the lm-evaluation-harness repository.
2. Install the requirements.
3. Download The Pile.
4. Place the pile files in the "pile" directory.
5. Run generate_13_grams.
6. Sort the generated 13-grams.
7. Compress the sorted 13-gram files and place them together with info.json.

Example commands:
```bash
export PYTHONHASHSEED=0
python -m scripts/clean_training_data/generate_13_grams \
       -dir path/to/working/directory \
       -n 13 \
       -buckets 500
python -m scripts/clean_training_data/sort_13_gram_buckets \
       -dir path/to/working/directory/output
python -m scripts/clean_training_data/compress_and_package \
       -dir path/to/working/directory \
       -output path/to/final/directory \
       -procs 8
```

**Cited passages**

~~~~text
[1] Decontamination > Pile Ngram Generation
The relevant scripts can be found in `scripts/clean_training_data`, which also import from
`lm_eval/decontamination/`

1. git clone https://github.com/EleutherAI/lm-evaluation-harness.git
2. pip install -r requirements.txt
3. Download The Pile from [The Eye](https://the-eye.eu/public/AI/pile/train/)
4. Place pile files in "pile" directory under "lm-evaluation-harness" (or create a symlink)
5. Run generate_13_grams.

```bash
export PYTHONHASHSEED=0
python -m scripts/clean_training_data/generate_13_grams \
       -dir path/to/working/directory \
       -n 13 \
       -buckets 500
```

Took approximately 4 days for us. We had the time to wait, but this could be scaled out by doing partial pile scans on multiple instances of this script and merging the relevant buckets. We fixed PYTHONHASHSEED to ensure reproducibility of bucket hashing in case you need to stop and start.

6. Sort the generated 13-grams.

```bash
python -m scripts/clean_training_data/sort_13_gram_buckets \
       -dir path/to/working/directory/output
```

Took approximately 5 days for us. You could speed this up by spreading the files around to different machines and running the sort script before gathering them together.

7. Compress the sorted 13 grams files and place them together with info.json.

This step only takes a few hours.

```bash
python -m scripts/clean_training_data/compress_and_package \
       -dir path/to/working/directory \
       -output path/to/final/directory \
       -procs 8
```
~~~~

## q12. My newline in a YAML prompt is printed literally. What is wrong?

**Answer**

The issue is likely due to the use of single quotes instead of double quotes for the string containing the newline character [1]. In YAML, single quotes preserve literal values, so `\n` is not interpreted as a newline character [2]. To fix this, use double quotes for the string, like this: `"First line\nSecond line"` [1, 2].

**Cited passages**

~~~~text
[1] Common Pitfalls and Troubleshooting Guide > YAML Configuration Issues > Newline Characters in YAML (\n)
**Problem:** When specifying newline characters in YAML, they may be interpreted incorrectly depending on how you format them.

```yaml
# ❌ WRONG: Single quotes don't process escape sequences
generation_kwargs:
  until: ['\n']  # Gets parsed as the literal characters '\' and 'n' i.e "\\n"

```
```yaml
# ✅ RIGHT: Use double quotes for escape sequences
generation_kwargs:
  until: ["\n"]  # Gets parsed as an actual newline character

```

**Solutions:**
- Use double quotes for strings containing escape sequences
- For multiline content, use YAML's block scalars (`|` or `>`)
- When generating YAML programmatically, be careful with how template engines handle escape sequences

[2] Common Pitfalls and Troubleshooting Guide > YAML Configuration Issues > Quoting in YAML
**When to use different types of quotes:**

- **No quotes**: Simple values (numbers, booleans, alphanumeric strings without special characters)
  ```yaml
  simple_value: plain text
  number: 42

  ```

- **Single quotes (')**:
  - Preserves literal values
  - Use when you need special characters to be treated literally
  - Escape single quotes by doubling them: `'It''s working'`
  ```yaml
  literal_string: 'The newline character \n is not processed here'
  path: 'C:\Users\name'  # Backslashes preserved

  ```

- **Double quotes (")**:
  - Processes escape sequences like `\n`, `\t`, etc.
  - Use for strings that need special characters interpreted
  - Escape double quotes with backslash: `"He said \"Hello\""`
  ```yaml
  processed_string: "First line\nSecond line"  # Creates actual newline
  unicode: "Copyright symbol: \u00A9"  # Unicode character

  ```
~~~~

## q13. How do I set the number of example shots?

**Answer**

You can set the number of few-shot examples using the `--num_fewshot` argument, which is abbreviated as `-f` [2]. Alternatively, you can specify the number of few-shot examples in the YAML file using the `fewshot_config` field, specifically the `samples` field, which can be a hardcoded list of examples or a callable returning them [1]. You can also use the `--num_fewshot` option with the `python -m scripts.write_out` command [4].

**Cited passages**

~~~~text
[1] New Task Guide > Creating a YAML file > Selecting and configuring a dataset
The full `fewshot_config` supports the following fields:

```yaml
fewshot_config:
  sampler: default        # Sampling strategy: "default" (random) or "first_n"
  split: train            # Dataset split to draw fewshot examples from (overrides fewshot_split)
  samples: [...]          # Hardcoded list of fewshot examples, or a callable returning them
  doc_to_text: "..."      # Override doc_to_text for fewshot examples only
  doc_to_target: "..."    # Override doc_to_target for fewshot examples only
  doc_to_choice: "..."    # Override doc_to_choice for fewshot examples only
  gen_prefix: "Answer:"   # Prefix for assistant response in fewshot examples
  fewshot_delimiter: "\n\n"  # Delimiter between fewshot examples
  target_delimiter: " "      # Delimiter between question and answer
```

All fields are optional. If not specified, they inherit from the parent `TaskConfig`. This allows you to format fewshot examples differently from the evaluation examples — useful when your fewshot source has different field names or requires different formatting.

You can also hardcode fewshot examples in the associated `utils.py` file:

```python
def list_fewshot_samples() -> list[dict]:
  return [{<sample 1>}, {<sample 2>}]
```

The function is not discovered automatically. Reference it from the task YAML through
`fewshot_config.samples`:

```yaml
fewshot_config:
  samples: !function utils.list_fewshot_samples
```

See `lm_eval/tasks/minerva_math/minerva_math_algebra.yaml` for a function-backed
example and `lm_eval/tasks/gsm8k/gsm8k-cot.yaml` for an inline YAML example.

In this case, each sample must contain the same fields as the samples in the above sets--for example, if `doc_to_text` expects an `input` field when rendering input prompts, these provided samples must include an `input` key.

If neither option is set, we will default to train/validation/test sets, in that order.

[2] User Guide > lm-eval run > Evaluation Settings
| Argument | Short | Description |
|----------|-------|-------------|
| `--num_fewshot` | `-f` | Number of few-shot examples in context. |
| `--batch_size` | `-b` | Batch size: integer, `auto`, or `auto:N` to auto-tune N times (default: 1). |
| `--max_batch_size` | | Maximum batch size when using `--batch_size auto`. |
| `--device` | | Device to use: `cuda`, `cuda:0`, `cpu`, `mps` (default: `cuda`). |
| `--gen_kwargs` | | Generation arguments as `key=val key2=val2`. Values parsed with `ast.literal_eval`. Example: `temperature=0.8 'stop=["\n\n"]'` |

[4] New Task Guide > Checking validity
After registering your task, you can now check on your data downloading and verify that the few-shot samples look as intended. Run the following command with your desired args:

```bash
python -m scripts.write_out \
    --output_base_path <path> \
    --tasks <your-task-name> \
    --sets <train | val | test> \
    --num_fewshot K \
    --num_examples N \
```

Open the file specified at the `--output_base_path <path>` and ensure it passes
a simple eye test.
~~~~

## q14. Where do I say which folder the results should be written to?

**Answer**

You specify the output directory or JSON file for results using the `--output_path` argument, which can be shortened to `-o` [1].

**Cited passages**

~~~~text
[1] User Guide > lm-eval run > Data and Output
| Argument | Short | Description |
|----------|-------|-------------|
| `--output_path` | `-o` | Output directory or JSON file for results. Required with `--log_samples`. |
| `--log_samples` | `-s` | Save all model inputs/outputs for post-hoc analysis. |
| `--samples` | `-E` | JSON mapping task names to sample indices, e.g., `'{"task1": [0,1,2]}'`. Incompatible with `--limit`. |
~~~~

## q15. How do I avoid repeating preprocessing on the next run?

**Answer**

You can use the `--cache_requests` argument to cache preprocessed prompts [2]. This will store the cached files in `lm_eval/cache/.cache` or the path set by the `LM_HARNESS_CACHE_PATH` environment variable [2]. The `--cache_requests` argument can be set to `true`, `refresh`, or `delete` [2].

**Cited passages**

~~~~text
[2] User Guide > lm-eval run > Caching and Performance
| Argument | Description |
|----------|-------------|
| `--cache_requests` | Cache preprocessed prompts: `true`, `refresh`, or `delete`. Cached files stored in `lm_eval/cache/.cache` or path set by `LM_HARNESS_CACHE_PATH` env var. |
| `--check_integrity` | Run task test suite validation before evaluation. |
~~~~

## q16. How do I add a system message before every prompt?

**Answer**

You can add a system message before every prompt using the `--system_instruction` argument [1]. This allows you to prepend a custom system instruction to prompts.

**Cited passages**

~~~~text
[1] User Guide > lm-eval run > Prompt Formatting
| Argument | Description |
|----------|-------------|
| `--system_instruction` | Custom system instruction prepended to prompts. |
| `--fewshot_as_multiturn` | Format few-shot examples as multi-turn conversation. Auto-enabled with `--apply_chat_template`. Set to `false` to disable. |
~~~~

## q17. How do I strip the chain of thought from a reasoning model's reply?

**Answer**

To strip the chain of thought from a reasoning model's reply, use the `think_end_token` and `enable_thinking` model arguments [1]. Set `enable_thinking` to `True` and specify the `think_end_token` that marks the end of the thinking section [1]. Everything up to and including the last occurrence of this token will be discarded from the output [1]. 

For example, with the `vllm` backend:
```bash
lm-eval run --model vllm \
  --model_args pretrained=Qwen/Qwen3-32B,enable_thinking=True,think_end_token="</think>" \
  --tasks gsm8k --apply_chat_template
```

**Cited passages**

~~~~text
[1] User Guide > lm-eval run > Evaluating Thinking/Reasoning Models
Models like Qwen3 or DeepSeek-R1 can produce a chain-of-thought reasoning trace before their final answer. To strip this thinking trace before metrics are computed, use the `think_end_token` and `enable_thinking` model arguments (passed via `--model_args`).

- `enable_thinking`: Activates thinking mode in the chat template (passed as a kwarg to `apply_chat_template`).
- `think_end_token`: The delimiter marking the end of the thinking section. Everything up to and including the last occurrence of this token is discarded from the output. **This option is required when using `enable_thinking=True`.**

With the `vllm` or `sglang` backends, `think_end_token` must be a **string** (e.g. `</think>`):

```bash
lm-eval run --model vllm \
  --model_args pretrained=Qwen/Qwen3-32B,enable_thinking=True,think_end_token="</think>" \
  --tasks gsm8k --apply_chat_template
```

With the `hf` backend, `think_end_token` can be either a **string** or a **token ID** (integer). Using the token ID avoids edge cases where the token string appears in normal text:

```bash
lm-eval run --model hf \
  --model_args pretrained=Qwen/Qwen3-32B,enable_thinking=True,think_end_token=200008 \
  --tasks gsm8k --apply_chat_template
```

OpenAI-compatible chat backends, including `local-chat-completions`, also accept a string `think_end_token`. The API server must include that delimiter in the returned message content:

```bash
lm-eval run --model local-chat-completions \
  --model_args model=Qwen/Qwen3-32B,base_url=http://localhost:8000/v1/chat/completions,think_end_token="</think>" \
  --tasks ifeval --apply_chat_template
```

The correct `think_end_token` for a given model can be found in its `tokenizer_config.json` (look for the token closing the thinking block in the chat template). For example, see [Qwen3-32B's tokenizer_config.json](https://huggingface.co/Qwen/Qwen3-32B/blob/main/tokenizer_config.json#L206).
~~~~

## q18. How can I see every benchmark that is available?

**Answer**

To see every benchmark that is available, you can check the `lm_eval/tasks/README.md` file, which contains a list of all tasks in the library along with a link to their subfolder for more information [1].

**Cited passages**

~~~~text
[1] New Task Guide > Checking performance + equivalence > Task Validity Checklist
The checklist is the following:

For adding novel benchmarks/datasets to the library:

- [ ] Is the task an existing benchmark in the literature?
  - [ ] Have you referenced the original paper that introduced the task?
  - [ ] If yes, does the original paper provide a reference implementation? If so, have you checked against the reference implementation and documented how to run such a test?

If other tasks on this dataset are already supported:

- [ ] Is the "Main" variant of this task clearly denoted?
- [ ] Have you provided a short sentence in a README on what each new variant adds / evaluates?
- [ ] Have you noted which, if any, published evaluation setups are matched by this variant?

It is recommended to include a filled-out copy of this checklist in the README.md for the subfolder you are creating, if you have created a new subfolder in `lm_eval/tasks`.

**Finally, please add a short description of your task(s), along with a link to its subfolder in lm_eval/tasks, to [`lm_eval/tasks/README.md`](https://github.com/EleutherAI/lm-evaluation-harness/blob/main/lm_eval/tasks/README.md) so that users can discover your task in the library, and follow the link to your README for more information about the variants supported, their task names, and the original source of the dataset and/or evaluation setup.**
~~~~

## q19. How do I upload my scores to the Hugging Face Hub?

**Answer**

To upload your scores to the Hugging Face Hub, you can use the `--hf_hub_log_args` argument [1]. This argument accepts several keys, including `push_results_to_hub` and `push_samples_to_hub`, which should be set to `True` to upload results and samples, respectively [1]. Additionally, you can specify the repository name for detailed and aggregated results using `details_repo_name` and `results_repo_name` [1]. 

Example:
```python
--hf_hub_log_args push_results_to_hub=True push_samples_to_hub=True details_repo_name=my_details_repo results_repo_name=my_results_repo
```

**Cited passages**

~~~~text
[1] User Guide > lm-eval run > HuggingFace Hub Logging
The `--hf_hub_log_args` argument accepts these keys:

| Key | Description |
|-----|-------------|
| `hub_results_org` | Organization name on HF Hub. Defaults to token owner. |
| `details_repo_name` | Repository name for detailed results. |
| `results_repo_name` | Repository name for aggregated results. |
| `push_results_to_hub` | `True`/`False` - push results to Hub. |
| `push_samples_to_hub` | `True`/`False` - push samples to Hub. Requires `--log_samples`. |
| `public_repo` | `True`/`False` - make repository public. |
| `leaderboard_url` | URL to associated leaderboard. |
| `point_of_contact` | Contact email for results dataset. |
| `gated` | `True`/`False` - gate the details dataset. |

---
~~~~

## q20. What class must my model inherit from?

**Answer**

Your model must subclass the `lm_eval.api.model.LM` class [1][4][5].

**Cited passages**

~~~~text
[1] New Model Guide > Interface
All models must subclass the `lm_eval.api.model.LM` class.

The LM class enforces a common interface via which we can extract responses from a model:

```python
class MyCustomLM(LM):
    #...
    def loglikelihood(self, requests: list[Instance]) -> list[tuple[float, bool]]:
        #...

    def loglikelihood_rolling(self, requests: list[Instance]) -> list[tuple[float, bool]]:
        #...

    def generate_until(self, requests: list[Instance]) -> list[str]:
        #...
    #...
```

Where `Instance` is a dataclass defined in [`lm_eval.api.instance`](https://github.com/EleutherAI/lm-evaluation-harness/blob/main/lm_eval/api/instance.py) with property `args` of request-dependent type signature described below.

We support three types of requests, consisting of different interactions / measurements with an autoregressive LM.

All three request types take as input `requests` of type `list[Instance]` that have a matching `Instance.request_type` to the method name.

- `generate_until`
  - Each request contains `Instance.args : Tuple[str, dict]` containing 1. an input string to the LM and 2. a dictionary of keyword arguments used to control generation parameters.
  - Using this input and these generation parameters, text will be sampled from the language model (typically until a maximum output length or specific stopping string sequences--for example, `{"until": ["\n\n", "."], "max_gen_toks": 128}`).
  - The generated output text from the model will then be returned.

[4] New Model Guide
This guide may be of special interest to users who are using the library outside of the repository, via installing the library via pypi and calling `lm_eval.evaluator.evaluate()` to evaluate an existing model.

In order to properly evaluate a given LM, we require implementation of a wrapper class subclassing the `lm_eval.api.model.LM` class, that defines how the Evaluation Harness should interface with your model. This guide walks through how to write this `LM` subclass via adding it to the library!

[5] Python API > Custom Models
To evaluate a custom model, create a subclass of `lm_eval.api.model.LM`:

```python
from lm_eval.api.model import LM

class MyCustomLM(LM):
    def __init__(self, model, batch_size=1):
        super().__init__()
        self.model = model
        self._batch_size = batch_size

    def loglikelihood(self, requests):
        # Return list of (logprob, is_greedy) tuples
        ...

    def generate_until(self, requests):
        # Return list of generated strings
        ...

    def loglikelihood_rolling(self, requests):
        # Return list of (logprob, is_greedy) tuples
        ...

    @property
    def batch_size(self):
        return self._batch_size
```

Then use it with `simple_evaluate()`:

```python
my_model = load_my_model()
lm = MyCustomLM(model=my_model, batch_size=16)

results = lm_eval.simple_evaluate(
    model=lm,
    tasks=["hellaswag"],
)
```

For detailed guidance on implementing custom models, see the [Model Guide](model_guide.md).

---
~~~~

## q21. How can a backend in my own package be picked up without forking?

**Answer**

To register a backend from an external package without forking, declare an `lm_eval.models` entry point [1]. This can be done in your package's `pyproject.toml` file [3][4]. For example:
```toml
[project.entry-points."lm_eval.models"]
my-backend = "my_pkg.models:MyBackendLM"
```
Then, run `lm-eval` with the `--model` flag and the name of your backend [1][3][4]. If the module is unpublished, use the `--plugins` flag to import it [3].

**Cited passages**

~~~~text
[1] New Model Guide > Registration > Registering a backend from an external package (plugins)
If your backend lives in your **own** package rather than in the `lm-eval` source
tree, you do not need to fork or edit `lm-eval`. Declare an `lm_eval.models` entry
point and `lm-eval --model <name>` resolves it at runtime:

[3] in your_project/pyproject.toml
```toml
[project.entry-points."lm_eval.models"]
my-backend = "my_pkg.models:MyBackendLM"
```

```bash
lm-eval run --model my-backend --tasks hellaswag
```

For unpublished modules, `--plugins my_pkg.models` imports them so their
`@register_model` decorator runs. Filters, metrics and aggregations work the same
way — see the [Plugin Guide](./plugins.md) for the full picture.

[4] Plugin Guide > 1. Entry points (zero-config, recommended for published packages)
Declare the entry point in your package's `pyproject.toml`, mapping the name
`lm-eval` should resolve to `module:object`:

```toml
[project.entry-points."lm_eval.models"]
my-backend = "your_pkg.models:MyBackendLM"

[project.entry-points."lm_eval.metrics"]
my-metric = "your_pkg.metrics:my_metric"
```

Once your package is `pip install`ed it works with no extra flags:

```bash
lm-eval run --model my-backend --tasks hellaswag
```

Discovery is **lazy**: the entry point is recorded as a placeholder, and your module
is only imported when the component is actually requested. A broken plugin therefore
only breaks runs that ask for it, and is reported with the offending name.

Your object can also carry its `@register_*` decorator — importing the module fires
the decorator, which upgrades the placeholder in place. The two are reconciled
automatically as long as the entry-point value and the decorated object agree.
~~~~

## q22. How do I make my model work with chat formatting?

**Answer**

To make your model work with chat formatting, you must implement three additional methods: 
1. `tokenizer_name` to return the name of the model's tokenizer and/or chat template [1, 2]. 
2. `chat_template` to get the appropriate chat template for the model based on the `chat_template` argument [1, 2]. 
3. `apply_chat_template` to process a chat history and create a string that can be tokenized and input into the model [3]. 

Here is a basic example of how these methods could be implemented:

```python
class MyCustomLM(LM):
    #...
    @property
    def tokenizer_name(self) -> str:
        return "my_tokenizer"

    def chat_template(self, chat_template: Union[bool, str] = False) -> str:
        if chat_template is False:
            return ""
        elif chat_template is True:
            return "default_template"
        else:
            return chat_template

    def apply_chat_template(self, chat_history: List[Dict[str, str]]) -> str:
        template = self.chat_template()
        # render the template with the chat history
        return template.render(chat_history)
```

**Cited passages**

~~~~text
[3] in your_project/pyproject.toml > Chat Templating
def apply_chat_template(self, chat_history: List[Dict[str, str]]) -> str:
        """
        Process a chat history to create a string that can be tokenized and input into the model.

        Args:
            chat_history (List[Dict[str, str]]): A list of dictionaries representing the chat history,
                where each dictionary has "role" and "content" keys.

        Returns:
            str: A string representing the chat history that can be tokenized and fed into the model.
        """
```

- `apply_chat_template`
  - This method performs the bulk of the work required for chat-formatting.
  - As input, a `chat_history: List[Dict[str, str]]` is passed in. This is a transcript of a conversation of a form similar to

  ```text
      [
        {"system": <user-provided system message such as "You are a helpful math-focused chatbot">},
        {"user": <task example - a few-shot example 'input'>}
        {"assistant": <correct response to the above example>},
        # ... more few-shot examples, potentially
        {"user": <test set query--response on which we will evaluate>},
      ]
  ```
~~~~

## q23. How do I load questions from a JSON file on my own disk?

**Answer**

To load questions from a JSON file on your own disk, you can specify the `dataset_path` as "json" and provide the path to your JSON file in the `dataset_kwargs` field [3]. Here is an example:

```yaml
dataset_path: json
dataset_kwargs:
  data_files: /path/to/my/json
```

Alternatively, you can use the `data_files` argument in the `dataset_kwargs` field to specify the path to your JSON file [1]:

```python
task_dict = task_manager.load(
    [
        {
            "task": "inline_task",
            "dataset_path": "json",
            "dataset_kwargs": {"data_files": {"test": "qa.jsonl"}},
            "test_split": "test",
            "doc_to_text": "question",
            "doc_to_target": "answer",
        },
    ]
)
```

**Cited passages**

~~~~text
[1] Python API > Using evaluate() > Mixed Task Sources
You can combine a built-in task, a task from `include_path`, and an inline task
configuration. Here, each line of `qa.jsonl` is a JSON object with `question`
and `answer` strings.

```python
from lm_eval.tasks import TaskManager

task_manager = TaskManager(include_path="/path/to/custom/tasks")
task_dict = task_manager.load(
    [
        "hellaswag",
        "my_custom_task",
        {
            "task": "inline_task",
            "dataset_path": "json",
            "dataset_kwargs": {"data_files": {"test": "qa.jsonl"}},
            "test_split": "test",
            "doc_to_text": "question",
            "doc_to_target": "answer",
        },
    ]
)
```

---

[3] New Task Guide > Creating a YAML file > Using Local Datasets
To load a local dataset for evaluation, you can specify data files in the `dataset_kwargs` field, such as the following for JSON files:

```yaml
dataset_path: json
dataset_name: null
dataset_kwargs:
  data_files: /path/to/my/json
```

Or with files already split into separate directories:

```yaml
dataset_path: arrow
dataset_kwargs:
  data_files:
    train: /path/to/arrow/train/data-00000-of-00001.arrow
    validation: /path/to/arrow/validation/data-00000-of-00001.arrow
```

Alternatively, if you have previously downloaded a dataset from huggingface hub (using `save_to_disk()`) and wish to use the local files, you will need to use `data_dir` under `dataset_kwargs` to point to where the directory is.

```yaml
dataset_path: hellaswag
dataset_kwargs:
  data_dir: hellaswag_local/
```

You can also set `dataset_path` as a directory path in your local system. This will assume that there is a loading script with the same name as the directory. [See datasets docs](https://huggingface.co/docs/datasets/loading#local-loading-script).
~~~~

## q24. How do I turn each dataset row into the text shown to the model?

**Answer**

You can turn each dataset row into the text shown to the model by using the `doc_to_text` field in your YAML config file [3]. This can be done in several ways: 
- by entering the feature name directly if no preprocessing is required [3], 
- by hard-coding the text [3], 
- by using a list of text as options [3], 
- or by using the Jinja 2 templating language to perform basic string manipulations [5]. 

For example, you can use Jinja 2 to string together features from your dataset like this [5]:

```yaml
doc_to_text: "{{passage}}\nQuestion: {{question}}?\nAnswer:"
```

**Cited passages**

~~~~text
[3] New Task Guide > Writing a Prompt Template > Basic prompts
If a dataset is straightforward enough, users can enter the feature name directly. This assumes that no preprocessing is required. For example in [Swag](https://github.com/EleutherAI/lm-evaluation-harness/blob/1710b42d52d0f327cb0eb3cb1bfbbeca992836ca/lm_eval/tasks/swag/swag.yaml#L10-L11), `doc_to_text` and `doc_to_target` given the name of one of the feature each.

```yaml
doc_to_text: startphrase
doc_to_target: label
```

Hard-coding is also possible as is the case in [SciQ](https://github.com/EleutherAI/lm-evaluation-harness/blob/1710b42d52d0f327cb0eb3cb1bfbbeca992836ca/lm_eval/tasks/sciq/sciq.yaml#L11).

```yaml
doc_to_target: 3
```

`doc_to_choice` can be directly given a list of text as option (See [Toxigen](https://github.com/EleutherAI/lm-evaluation-harness/blob/1710b42d52d0f327cb0eb3cb1bfbbeca992836ca/lm_eval/tasks/toxigen/toxigen.yaml#L11))

```yaml
doc_to_choice: ['No', 'Yes']
```

if a dataset feature is already a list, you can set the name of the feature as `doc_to_choice` (See [Hellaswag](https://github.com/EleutherAI/lm-evaluation-harness/blob/e0eda4d3ffa10e5f65e0976161cd134bec61983a/lm_eval/tasks/hellaswag/hellaswag.yaml#L13))

```yaml
doc_to_choice: choices
```

[5] New Task Guide > Writing a Prompt Template > Writing a prompt with Jinja 2
We support the [Jinja 2](https://jinja.palletsprojects.com/en/3.1.x/) templating language for writing prompts. In practice, this means you can take your dataset's columns and do many basic string manipulations to place each document into prompted format.

Take for example the dataset `super_glue/boolq`. As input, we'd like to use the features `passage` and `question` and string them together so that for a sample line `doc`, the model sees something in the format of:

```text
doc["passage"]
Question: doc["question"]?
Answer:
```

We do this by [writing](https://github.com/EleutherAI/lm-evaluation-harness/blob/1710b42d52d0f327cb0eb3cb1bfbbeca992836ca/lm_eval/tasks/super_glue/boolq/default.yaml#L9C1-L9C61)

```yaml
doc_to_text: "{{passage}}\nQuestion: {{question}}?\nAnswer:"
```

Such that `{{passage}}` will be replaced by `doc["passage"]` and `{{question}}` with `doc["question"]` when rendering the prompt template.

Our intended output is for the model to predict a single whitespace, and then the answer to the question. We do this via:

```yaml
doc_to_target: "{{answer}}"
```
~~~~

## q25. Can I build a prompt with a Python function?

**Answer**

Yes, you can build a prompt with a Python function [1]. This can be done by defining a Python helper function in the same directory as the YAML config and loading it in `doc_to_target` using the `!function` operator [1]. For example:

```python
def wikitext_detokenizer(doc):
    string = doc["page"]
    # contractions
    string = string.replace("s '", "s'")
    string = re.sub(r"/' [0-9]/", r"/'[0-9]/", string)
    ...
    string = string.replace(" 's", "'s")

    return string
```

And in the YAML file:

```yaml
doc_to_target: !function preprocess_wikitext.wikitext_detokenizer
```

**Cited passages**

~~~~text
[1] New Task Guide > Writing a Prompt Template > Using Python Functions for Prompts
There may be cases where the prompt we want to implement is easier expressed in Python instead of Jinja 2. For this, we can use Python helper functions that are defined in the YAML config. It should be noted that the function script must be in the same directory as the yaml.

A good example is WikiText that requires a lot of regex rules to clean the samples.

```python
def wikitext_detokenizer(doc):
    string = doc["page"]
    # contractions
    string = string.replace("s '", "s'")
    string = re.sub(r"/' [0-9]/", r"/'[0-9]/", string)
    ...
    string = string.replace(" 's", "'s")

    return string
```

We can load this function in `doc_to_target` by using a `!function` operator after `doc_to_target` and followed by `<file name>.<function name>`. In the file [wikitext.yaml](https://github.com/EleutherAI/lm-evaluation-harness/blob/main/lm_eval/tasks/wikitext/wikitext.yaml) we write:

```yaml
doc_to_target: !function preprocess_wikitext.wikitext_detokenizer
```
~~~~

## q26. How do I choose how answers are scored?

**Answer**

To choose how answers are scored, you need to decide on the metrics to use for evaluation [1]. If it's a multiple choice task, you can check the model's accuracy in choosing the correct answer choice [1]. If it's a generation task, you can check how often the model outputs the exact ground-truth output string [1]. If the answer is no to these questions, you'll need to record the scoring metrics to use, which can be listed in a specific format [1]. You can also use natively supported metrics, custom metrics, or metrics from HuggingFace Evaluate [1]. Additionally, you can configure the scoring details by setting parameters such as `metric_list`, `output_type`, and `filter_list` [5].

**Cited passages**

~~~~text
[1] New Task Guide > Writing a Prompt Template > Setting metrics
You're almost done! Now we need to choose how to score our task.

- *If this is a multiple choice task:* do you just want to check your model's accuracy in choosing the correct answer choice?
- *If this is a generation task:* do you just want to check how often your model outputs *exactly the ground-truth output string provided*?

If the answer to the above is no: you'll need to record what scoring metrics to use! Metrics can be listed in the following format:

```yaml
metric_list:
  - metric: <name of the metric here>
    aggregation: <name of the aggregation fn here>
    higher_is_better: <true or false>
  - metric: !function script.function
    aggregation: ...
    higher_is_better: ...
```

`aggregation` and `higher_is_better` can optionally be left out to default to the manually-set defaults if using a natively supported metric, otherwise it must be defined explicitly (for example, when using a custom metric implemented as a function).

For a full list of natively supported metrics and aggregation functions see [`docs/task_guide.md`](https://github.com/EleutherAI/lm-evaluation-harness/blob/main/docs/task_guide.md). To ship a custom metric, aggregation or filter from your own package rather than adding it to the `lm-eval` source tree, see the [Plugin Guide](./plugins.md). All metrics supported in [HuggingFace Evaluate](https://github.com/huggingface/evaluate/tree/main/metrics) can also be used, and will be loaded if a given metric name is not one natively supported in `lm-eval` or `hf_evaluate` is set to `true`.

[5] Task Configuration > Configurations > Parameters
Scoring details:

- **metric_list** (`str`, *optional*, defaults to None) — A list of metrics to use for evaluation. See docs for expected format.
- **output_type** (`str`, *optional*, defaults to "generate_until") — Selects the type of model output for the given task. Options are `generate_until`, `loglikelihood`, `loglikelihood_rolling`, and `multiple_choice`.
- **generation_kwargs** (`dict`, *optional*) — Auxiliary arguments for the `generate` function from HF transformers library. Advanced keyword arguments may not be supported for non-HF LM classes.
- **repeats** (`int`, *optional*, defaults to 1) — Number of repeated runs through model for each sample. Can be used for cases such as self-consistency.
- **filter_list** (`Union[str, list]`, *optional*) — List of filters to postprocess model outputs. See below for further detail on the filter API.
- **should_decontaminate** (`bool`, *optional*, defaults to False) - Whether to decontaminate or not.
- **doc_to_decontamination_query** (`str`, *optional*) — Query for decontamination if `should_decontaminate` is True. If `should_decontaminate` is True but `doc_to_decontamination_query` is `None`, `doc_to_decontamination_query` will follow `doc_to_text`.

Other:

- **metadata** (`dict`, *optional*) — An optional field where arbitrary metadata can be passed. Most tasks should include a `version` key in this field that is used to denote the version of the yaml config. Other special metadata keys are: `num_fewshot`, to override the printed `n-shot` table column for a task. Will also be passed to the `custom_dataset` function if defined.
~~~~

## q27. How should I mark a change to an existing benchmark so old scores are not confused with new ones?

**Answer**

To mark a change to an existing benchmark, you should increase the version number by 1 in the task or group config file [1]. You should also add a changelog to the task's README.md noting the date, PR number, what version you have updated to, and a one-liner describing the change [1]. For example:

```yaml
metadata:
  version: 1
```

And in the README.md:

- \[Dec 25, 2023\] (PR #999) Version 0.0 -> 1.0: Fixed a bug with answer extraction that led to underestimated performance.

**Cited passages**

~~~~text
[1] New Task Guide > Versioning
One key feature in LM Evaluation Harness is the ability to version tasks and groups--that is, mark them with a specific version number that can be bumped whenever a breaking change is made.

This version info can be provided by adding the following to your new task or group config file:

```yaml
metadata:
  version: 0
```

Now, whenever a change needs to be made to your task in the future, please increase the version number by 1 so that users can differentiate the different task iterations and versions.

If you are incrementing a task's version, please also consider adding a changelog to the task's README.md noting the date, PR number, what version you have updated to, and a one-liner describing the change.

for example,

- \[Dec 25, 2023\] (PR #999) Version 0.0 -> 1.0: Fixed a bug with answer extraction that led to underestimated performance.
~~~~

## q28. What must be true before a new benchmark can be submitted?

**Answer**

Before a new benchmark can be submitted, the task validity checklist must be completed [1]. This includes checking if the task is an existing benchmark in the literature, referencing the original paper, and checking against the reference implementation if available [1]. Additionally, if other tasks on the dataset are already supported, the "Main" variant of the task must be clearly denoted, and a short sentence describing each new variant must be provided [1]. The task must also be well-tested and, where applicable, precedented [2]. A filled-out copy of the checklist should be included in the README.md for the subfolder [1].

**Cited passages**

~~~~text
[1] New Task Guide > Checking performance + equivalence > Task Validity Checklist
The checklist is the following:

For adding novel benchmarks/datasets to the library:

- [ ] Is the task an existing benchmark in the literature?
  - [ ] Have you referenced the original paper that introduced the task?
  - [ ] If yes, does the original paper provide a reference implementation? If so, have you checked against the reference implementation and documented how to run such a test?

If other tasks on this dataset are already supported:

- [ ] Is the "Main" variant of this task clearly denoted?
- [ ] Have you provided a short sentence in a README on what each new variant adds / evaluates?
- [ ] Have you noted which, if any, published evaluation setups are matched by this variant?

It is recommended to include a filled-out copy of this checklist in the README.md for the subfolder you are creating, if you have created a new subfolder in `lm_eval/tasks`.

**Finally, please add a short description of your task(s), along with a link to its subfolder in lm_eval/tasks, to [`lm_eval/tasks/README.md`](https://github.com/EleutherAI/lm-evaluation-harness/blob/main/lm_eval/tasks/README.md) so that users can discover your task in the library, and follow the link to your README for more information about the variants supported, their task names, and the original source of the dataset and/or evaluation setup.**

[2] New Task Guide > Checking performance + equivalence
It's now time to check models' performance on your task! In the evaluation harness, we intend to support a wide range of evaluation tasks and setups, but prioritize the inclusion of already-proven benchmarks following the precise evaluation setups in the literature where possible.

To enable this, we provide a checklist that should be completed when contributing a new task, to enable accurate book-keeping and to ensure that tasks added to the library are well-tested and, where applicable, precedented.
~~~~

## q29. Who wins if a plugin uses the same name as a built-in metric?

**Answer**

Built-in components always win [1]. If a plugin declares the same name as a built-in metric, such as `acc`, the plugin will be skipped and the core metric will be used instead [1].

**Cited passages**

~~~~text
[1] Plugin Guide > Precedence
Built-in components always win. Discovery skips any alias that is already
registered, so a plugin declaring `acc` cannot shadow the core `acc` metric — the
plugin module is not even imported. Pick a distinctive name.
~~~~

## q30. What does the evaluation function give back in Python?

**Answer**

The `simple_evaluate()` function returns a dictionary with several keys, including "results", "configs", "versions", "n-shot", "higher_is_better", "n-samples", and "samples" [3]. The "results" key contains another dictionary with task names as keys and metric names as values, along with their corresponding values and standard errors [3].

**Cited passages**

~~~~text
[3] Python API > Using simple_evaluate() > Return Value
`simple_evaluate()` returns a dictionary with:

```python
{
    "results": {
        "task_name": {
            "metric_name": value,
            "metric_name,stderr": stderr_value,
        }
    },
    "configs": {...},      # Task configurations
    "versions": {...},     # Task versions
    "n-shot": {...},       # Few-shot counts
    "higher_is_better": {...},
    "n-samples": {...},
    "samples": {...},      # If log_samples=True
}
```

---
~~~~

## q31. How do I evaluate a model I have already loaded myself?

**Answer**

To evaluate a model you have already loaded, create a subclass of `lm_eval.api.model.LM` [1] and use it with `simple_evaluate()` [1]. Alternatively, you can use a pre-initialized model with `simple_evaluate()` as shown in [2]. 

Here is an example using a pre-initialized model [2]:
```python
import lm_eval
from lm_eval.models.huggingface import HFLM

# Initialize model separately
lm = HFLM(pretrained="gpt2", batch_size=16)

results = lm_eval.simple_evaluate(
    model=lm,
    tasks=["hellaswag"],
    num_fewshot=0,
)
```

**Cited passages**

~~~~text
[1] Python API > Custom Models
To evaluate a custom model, create a subclass of `lm_eval.api.model.LM`:

```python
from lm_eval.api.model import LM

class MyCustomLM(LM):
    def __init__(self, model, batch_size=1):
        super().__init__()
        self.model = model
        self._batch_size = batch_size

    def loglikelihood(self, requests):
        # Return list of (logprob, is_greedy) tuples
        ...

    def generate_until(self, requests):
        # Return list of generated strings
        ...

    def loglikelihood_rolling(self, requests):
        # Return list of (logprob, is_greedy) tuples
        ...

    @property
    def batch_size(self):
        return self._batch_size
```

Then use it with `simple_evaluate()`:

```python
my_model = load_my_model()
lm = MyCustomLM(model=my_model, batch_size=16)

results = lm_eval.simple_evaluate(
    model=lm,
    tasks=["hellaswag"],
)
```

For detailed guidance on implementing custom models, see the [Model Guide](model_guide.md).

---

[2] Python API > Using simple_evaluate() > With a Pre-initialized Model
```python
import lm_eval
from lm_eval.models.huggingface import HFLM

# Initialize model separately
lm = HFLM(pretrained="gpt2", batch_size=16)

results = lm_eval.simple_evaluate(
    model=lm,
    tasks=["hellaswag"],
    num_fewshot=0,
)
```
~~~~

## q32. How do I compare several models in one script?

**Answer**

You can compare several models in one script by using a loop to evaluate each model and store the results in a dictionary [1]. Here's an example:

```python
import lm_eval

models = [
    "gpt2",
    "gpt2-medium",
    "gpt2-large",
]

all_results = {}
for model_name in models:
    results = lm_eval.simple_evaluate(
        model="hf",
        model_args=f"pretrained={model_name}",
        tasks=["hellaswag"],
        batch_size="auto",
    )
    all_results[model_name] = results["results"]
```

**Cited passages**

~~~~text
[1] Python API > Examples > Batch Evaluation of Multiple Models
```python
import lm_eval

models = [
    "gpt2",
    "gpt2-medium",
    "gpt2-large",
]

all_results = {}
for model_name in models:
    results = lm_eval.simple_evaluate(
        model="hf",
        model_args=f"pretrained={model_name}",
        tasks=["hellaswag"],
        batch_size="auto",
    )
    all_results[model_name] = results["results"]
```
~~~~

## q33. How do I write the results to disk from Python?

**Answer**

You can write the results to disk from Python using the `json.dump()` function [1]. Here's an example:
```python
import json
import lm_eval
from lm_eval.utils import handle_non_serializable

results = lm_eval.simple_evaluate(
    model="hf",
    model_args="pretrained=gpt2",
    tasks=["hellaswag"],
)

# Save results
with open("results.json", "w") as f:
    json.dump(results, f, default=handle_non_serializable, indent=2)
```

**Cited passages**

~~~~text
[1] Python API > Examples > Save and Load Results
```python
import json
import lm_eval
from lm_eval.utils import handle_non_serializable

results = lm_eval.simple_evaluate(
    model="hf",
    model_args="pretrained=gpt2",
    tasks=["hellaswag"],
)

# Save results
with open("results.json", "w") as f:
    json.dump(results, f, default=handle_non_serializable, indent=2)
```
~~~~

## q34. How can I pull the final number out of a long model answer?

**Answer**

To pull the final number out of a long model answer, you can use a filter pipeline with a regex function to extract the numerical answer [5]. For example:

```yaml
- name: "extract_number"
  filter:
    - function: "regex"
      regex_pattern: "The answer is (\\-?[0-9\\.\\,]*[0-9]+)"
```

This will extract the numerical answer from the model's response [5]. You can also apply majority voting to multiple responses and then extract the final answer [5].

**Cited passages**

~~~~text
[5] Task Configuration > Filters > Multiple Filter Pipelines
- applying the same regex to all responses, to get the numerical answer from the model for each of the 64 responses per problem
- applying majority voting to all responses, which then returns a length-1 `[<majority answer>]` list for each
- taking the first element of this length-1 list, to then score the sole response `<majority answer>` for each document.

```yaml
- name: "maj@64"
  filter:
    - function: "regex"
      regex_pattern: "The answer is (\\-?[0-9\\.\\,]*[0-9]+)"
    - function: "majority_vote"
    - function: "take_first"
```

Our final filter pipeline, "maj@8", does majority voting across the first 8 of the model's responses per document via:

- subsetting the len-64 list of responses `[answer1, answer2, ..., answer64]` to `[answer1, answer2, ..., answer8]` for each document
- performing the same sequence of filters on these new sets of 8 responses, for each document.

```yaml
- name: "maj@8"
  filter:
    - function: "take_first_k"
      k: 8
    - function: "regex"
      regex_pattern: "The answer is (\\-?[0-9\\.\\,]*[0-9]+)"
    - function: "majority_vote"
    - function: "take_first"
```

Thus, given the 64 responses from our LM on each document, we can report metrics on these responses in these 3 different ways, as defined by our filter pipelines.
~~~~

## q35. How can one task file reuse the settings of another?

**Answer**

You can base a YAML on another YAML file as a template by using `include` in the YAML file and writing the name of the template you want to base from [4]. This assumes that the base template is in the same directory, otherwise you will need to define the full path. For example:

```yaml
include: <YAML filename or with full path>
...
```

**Cited passages**

~~~~text
[4] Task Configuration > Including a Base YAML
You can base a YAML on another YAML file as a template. This can be handy when you need to just change the prompt for `doc_to_text` but keep the rest the same or change `filters` to compare which is better. Simply use `include` in the YAML file and write the name of the template you want to base from. This assumes that the base template is in the same directory. Otherwise, You will need to define the full path.

```yaml
include: <YAML filename or with full path>
...
```

You can find an example of how to use this feature at [gsm8k-cot-self-consistency.yaml](https://github.com/EleutherAI/lm-evaluation-harness/blob/main/lm_eval/tasks/gsm8k/gsm8k-cot-self-consistency.yaml) where it is based off [gsm8k-cot.yaml](https://github.com/EleutherAI/lm-evaluation-harness/blob/main/lm_eval/tasks/gsm8k/gsm8k-cot.yaml)
~~~~

## q36. Which metrics come built in?

**Answer**

The built-in metrics are:
- `acc` (accuracy)
- `acc_norm` (length-normalized accuracy)
- `acc_mutual_info` (baseline loglikelihood - normalized accuracy)
- `perplexity`
- `word_perplexity` (perplexity per word)
- `byte_perplexity` (perplexity per byte)
- `bits_per_byte`
- `matthews_corrcoef` (Matthews correlation coefficient)
- `f1` (F1 score)
- `bleu`
- `chrf`
- `ter` [4]

**Cited passages**

~~~~text
[4] Task Configuration > Passing Arguments to Metrics > Natively Supported Metrics
Here we list all metrics currently supported natively in `lm-eval`:

Metrics:

- `acc` (accuracy)
- `acc_norm` (length-normalized accuracy)
- `acc_mutual_info` (baseline loglikelihood - normalized accuracy)
- `perplexity`
- `word_perplexity` (perplexity per word)
- `byte_perplexity` (perplexity per byte)
- `bits_per_byte`
- `matthews_corrcoef` (Matthews correlation coefficient)
- `f1` (F1 score)
- `bleu`
- `chrf`
- `ter`

Aggregation functions:

- `mean`
- `median`
- `perplexity`
- `weighted_perplexity`
- `bits_per_byte`
~~~~

## q37. How do I report one combined score over several related tasks?

**Answer**

To report one combined score over several related tasks, you can define a group in a YAML config file [1]. This group can include multiple tasks and specify an aggregate metric, such as the mean of the tasks' accuracies [1]. For example:

```yaml
group: nli_tasks
task:
  - cb
  - anli_r1
  - rte
aggregate_metric_list:
  - metric: acc
    aggregation: mean
    weight_by_size: true
metadata:
  version: 1.0
```

This will calculate the mean accuracy of the tasks `cb`, `anli_r1`, and `rte`, and report it as a single score [1]. You can also specify whether to use a micro or macro average by setting `weight_by_size` to `true` or `false` [1].

**Cited passages**

~~~~text
[1] New Task Guide > Writing a Prompt Template > Advanced Group Configs
While `tag` values are helpful when you want to be able to quickly and conveniently run a set of related tasks via `--tasks my_tag_name`, often, we wish to implement more complex logic. For example, the MMLU benchmark contains 57 *subtasks* that must all be *averaged* together in order to report a final 'MMLU score'.

Groupings of tasks might also use particular variants of a task--for example, we might want to default to evaluating a task as 5-shot when called as part of a given grouping, but not have a preference for number of shots when evaluating it as a standalone.

We implement this via **groups**, which are distinct from tags. Groups can be implemented via *group config* YAML files, which are laid out similarly but slightly differently to tasks' YAML configs.

The most basic form of group can be defined via a YAML config similar to the following:

```yaml
group: nli_tasks
task:
  - cb
  - anli_r1
  - rte
metadata:
  version: 1.0
```

This will behave almost identically to a `tag` that includes these 3 tasks, but with one key distinction: we'll print the `nli_tasks` group as a row (with no associated metrics) in our table of outputs, and visually show that these 3 tasks appear under its subheader.

Now, let's assume we actually want to report an aggregate score for `nli_tasks`. We would instead use a YAML config like the following:

```yaml
group: nli_tasks
task:
  - cb
  - anli_r1
  - rte
aggregate_metric_list:
  - metric: acc
    aggregation: mean
    weight_by_size: true # defaults to `true`. Set this to `false` to do a "macro" average (taking each subtask's average accuracy, and summing those accuracies and dividing by 3)--by default we do a "micro" average (retain all subtasks' per-document accuracies, and take the mean over all documents' accuracies to get our aggregate mean).
metadata:
  version: 1.0
```
~~~~

## q38. How do I give a metric extra options such as ignoring case?

**Answer**

You can give a metric extra options by listing them as auxiliary arguments in the `metric_list` argument when building the YAML config [1]. For example, to ignore case and punctuation for the `exact_match` metric, you can use the following YAML code:

```yaml
metric_list:
  - metric: exact_match
    ignore_case: true
    ignore_punctuation: false
```

**Cited passages**

~~~~text
[1] Task Configuration > Passing Arguments to Metrics
Metrics can be defined in the `metric_list` argument when building the YAML config. Multiple metrics can be listed along with any auxiliary arguments. For example, setting the [`exact_match` metric](https://github.com/huggingface/evaluate/tree/main/metrics/exact_match), auxiliary arguments such as `ignore_case`, `ignore_punctuation`, `regexes_to_ignore` can be listed as well. They will be added to the metric function as `kwargs`. Some metrics have predefined values for `aggregation` and `higher_is_better` so listing the metric name only can be sufficient.

```yaml
metric_list:
  - metric: acc
  - metric: exact_match
    aggregation: mean
    higher_is_better: true
    ignore_case: true
    ignore_punctuation: false
    regexes_to_ignore:
      - ","
      - "\\$"
```
~~~~
