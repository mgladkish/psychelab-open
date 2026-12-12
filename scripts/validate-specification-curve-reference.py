"""Independent numerical oracle for the Specification-Curve Synthetic Data Lab.

Requires Python 3.12+, NumPy 2.x and statsmodels 0.14.6. This intentionally
reimplements the fixed fixture generator instead of importing application code.
It evaluates every covariance readout in the fixed specification universe. The
committed TypeScript contract retains a compact anchor set; Stage 8D also pins
the complete output as independent acceptance evidence.
"""

from __future__ import annotations

import json
import sys
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import statsmodels.api as sm


CRITICAL_VALUE = 1.959963984540054


@dataclass(frozen=True)
class Row:
    exposure: float
    baseline: float
    primary_score: float
    alternative_score: float
    completed: bool
    attention_passed: bool
    plausible_duration: bool


def rounded(value: float) -> float:
    return round(value, 8)


def uniform_generator(seed: int):
    state = seed & 0xFFFFFFFF
    while True:
        state = (1_664_525 * state + 1_013_904_223) & 0xFFFFFFFF
        yield state / 4_294_967_296


def noise(uniform) -> float:
    return sum(next(uniform) for _ in range(4)) - 2


def flags(index: int, duration_noise: float):
    return (
        index % 29 != 0,
        index % 17 != 0,
        index % 31 != 0 and duration_noise > -1.35,
    )


def randomized_workshop() -> list[Row]:
    uniform = uniform_generator(2_023_110_7)
    rows = []
    for index in range(1, 241):
        baseline_noise = noise(uniform)
        outcome_noise = noise(uniform)
        alternative_noise = noise(uniform)
        duration_noise = noise(uniform)
        exposure = 1.0 if ((index * 73 + 19) % 240) < 120 else 0.0
        baseline = rounded(0.72 * baseline_noise)
        primary = rounded(
            0.32 * exposure
            + 0.55 * baseline
            + (0.55 + 0.25 * abs(baseline)) * outcome_noise
        )
        alternative = rounded(
            0.26 * exposure + 0.45 * baseline + 0.58 * alternative_noise
        )
        rows.append(Row(exposure, baseline, primary, alternative, *flags(index, duration_noise)))
    return rows


def observational_panel() -> list[Row]:
    uniform = uniform_generator(2_024_020_9)
    rows = []
    for index in range(1, 321):
        baseline_noise = noise(uniform)
        exposure_noise = noise(uniform)
        outcome_noise = noise(uniform)
        alternative_noise = noise(uniform)
        duration_noise = noise(uniform)
        baseline = rounded(0.78 * baseline_noise)
        exposure = rounded(0.68 * baseline + 0.62 * exposure_noise)
        primary = rounded(
            0.18 * exposure
            + 0.62 * baseline
            + (0.5 + 0.32 * abs(exposure)) * outcome_noise
        )
        alternative = rounded(
            0.1 * exposure + 0.48 * baseline + 0.58 * alternative_noise
        )
        rows.append(Row(exposure, baseline, primary, alternative, *flags(index, duration_noise)))
    return rows


def eligible(row: Row, exclusion: str) -> bool:
    if exclusion == "lenient":
        return row.completed
    if exclusion == "preregistered":
        return row.completed and row.attention_passed
    return row.completed and row.attention_passed and row.plausible_duration


def outcome_value(row: Row, outcome: str) -> float:
    if outcome == "primary-score":
        return row.primary_score
    if outcome == "alternative-score":
        return row.alternative_score
    return rounded(row.primary_score - row.baseline)


OUTCOMES = ("primary-score", "alternative-score", "change-score")
EXCLUSIONS = ("preregistered", "lenient", "strict")
COVARIATES = ("none", "baseline")
COVARIANCES = ("classical", "hc3")
READOUTS = tuple(
    (outcome, exclusion, covariate, covariance)
    for outcome in OUTCOMES
    for exclusion in EXCLUSIONS
    for covariate in COVARIATES
    for covariance in COVARIANCES
)


def evaluate(dataset_id: str, rows: list[Row], anchor) -> dict:
    outcome, exclusion, covariate, covariance = anchor
    retained = [row for row in rows if eligible(row, exclusion)]
    y = np.array([outcome_value(row, outcome) for row in retained])
    columns = [np.ones(len(retained)), np.array([row.exposure for row in retained])]
    if covariate == "baseline":
        columns.append(np.array([row.baseline for row in retained]))
    x = np.column_stack(columns)
    fit = sm.OLS(y, x).fit()
    selected = fit if covariance == "classical" else fit.get_robustcov_results(cov_type="HC3")
    estimate = float(selected.params[1])
    standard_error = float(selected.bse[1])
    return {
        "id": "--".join((dataset_id, *anchor)),
        "retainedSample": len(retained),
        "parameterCount": x.shape[1],
        "estimate": estimate,
        "standardError": standard_error,
        "lower": estimate - CRITICAL_VALUE * standard_error,
        "upper": estimate + CRITICAL_VALUE * standard_error,
    }


def payload() -> dict:
    datasets = {
        "randomized-workshop": randomized_workshop(),
        "observational-panel": observational_panel(),
    }
    return {
        "acceptanceId": "specification-curve-lab-complete-oracle-v1",
        "oracle": {
            "python": ".".join(map(str, sys.version_info[:3])),
            "numpy": np.__version__,
            "statsmodels": sm.__version__,
            "interval": "two-sided 95% Wald, standard-normal critical value",
            "criticalValue": CRITICAL_VALUE,
        },
        "eligibilityCounts": {
            dataset_id: {
                exclusion: sum(eligible(row, exclusion) for row in rows)
                for exclusion in ("preregistered", "lenient", "strict")
            }
            for dataset_id, rows in datasets.items()
        },
        "readouts": [
            evaluate(dataset_id, rows, readout)
            for dataset_id, rows in datasets.items()
            for readout in READOUTS
        ],
    }


def main() -> None:
    rendered = json.dumps(payload(), indent=2, sort_keys=True) + "\n"
    if len(sys.argv) == 1:
        print(rendered, end="")
        return
    if len(sys.argv) == 3 and sys.argv[1] == "--output":
        Path(sys.argv[2]).write_text(rendered, encoding="utf-8", newline="\n")
        return
    raise SystemExit("usage: validate-specification-curve-reference.py [--output PATH]")


if __name__ == "__main__":
    main()
