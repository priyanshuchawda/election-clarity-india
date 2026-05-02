import { isFiniteToolNumber, isOptionalToolBoolean } from "../tool-argument-schemas";
import {
  publicInvalidArguments,
  sanitizeToolData,
  type FunctionCallResult,
} from "../tool-sanitizer";

export async function executeEligibilityTool(
  args: Record<string, unknown>,
): Promise<FunctionCallResult> {
  if (
    !isFiniteToolNumber(args.age) ||
    args.age < 0 ||
    args.age > 130 ||
    !isOptionalToolBoolean(args.isCitizen) ||
    !isOptionalToolBoolean(args.hasResidencyProof)
  ) {
    return publicInvalidArguments("check_voter_eligibility");
  }

  const age = args.age;
  const isCitizen = args.isCitizen ?? true;
  const hasResidency = args.hasResidencyProof ?? true;

  const eligible = age >= 18 && isCitizen && hasResidency;
  const reasons: string[] = [];

  if (age < 18) reasons.push(`Age ${age} is below the minimum of 18 years.`);
  if (!isCitizen) reasons.push("Indian citizenship is required.");
  if (!hasResidency) reasons.push("Proof of ordinary residence in the constituency is required.");

  return {
    toolName: "check_voter_eligibility",
    success: true,
    data: sanitizeToolData({
      eligible,
      age,
      isCitizen,
      hasResidencyProof: hasResidency,
      reasons: eligible
        ? ["You meet all eligibility criteria to vote in Indian elections."]
        : reasons,
      nextSteps: eligible
        ? [
            "Check your registration at https://voters.eci.gov.in/",
            "If not registered, fill Form 6 at https://www.nvsp.in/Forms/Forms/form6",
          ]
        : age < 18
          ? ["You will be eligible to vote once you turn 18."]
          : ["Contact your local ERO office for assistance."],
      officialSource: "https://voters.eci.gov.in/",
    }),
  };
}
