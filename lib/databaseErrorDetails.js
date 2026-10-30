const ERROR_KINDS = {
  dns: new Set(["EAI_AGAIN", "EAI_FAIL", "EAI_NODATA", "ENOTFOUND"]),
  connectionTimeout: new Set(["ETIMEDOUT", "P1002"]),
  poolExhausted: new Set(["P2024", "53300"]),
  unavailable: new Set([
    "P1001",
    "P1017",
    "ECONNREFUSED",
    "ECONNRESET",
    "EHOSTUNREACH",
    "ENETUNREACH",
  ]),
  authentication: new Set(["P1000", "P1010", "28P01", "28000"]),
  queryTimeout: new Set(["57014"]),
};

function getErrorChain(error) {
  const chain = [];
  const seen = new Set();
  let current = error;

  while (
    current &&
    typeof current === "object" &&
    !seen.has(current) &&
    chain.length < 5
  ) {
    chain.push(current);
    seen.add(current);
    current = current.cause;
  }

  return chain;
}

export function getDatabaseErrorDetails(error) {
  const chain = getErrorChain(error);
  const codes = chain
    .flatMap((item) => [item.code, item.meta?.code])
    .filter(Boolean);
  const kind =
    Object.entries(ERROR_KINDS).find(([, knownCodes]) =>
      codes.some((code) => knownCodes.has(String(code))),
    )?.[0] || "unknown";

  return {
    kind,
    diagnostic: {
      name: chain[0]?.name || "UnknownError",
      code: chain[0]?.code || null,
      prismaCode: codes.find((code) => /^P\d{4}$/.test(String(code))) || null,
      causeCode: chain[1]?.code || null,
    },
  };
}

export function getDatabaseFailure(error, fallbackMessage) {
  const details = getDatabaseErrorDetails(error);

  if (details.kind === "dns") {
    return {
      ...details,
      status: 503,
      message:
        "Database hostname could not be resolved. Please try again shortly.",
    };
  }

  if (details.kind === "connectionTimeout") {
    return {
      ...details,
      status: 503,
      message: "Database connection timed out. Please try again shortly.",
    };
  }

  if (details.kind === "poolExhausted") {
    return {
      ...details,
      status: 503,
      message: "The database is busy. Please try again shortly.",
    };
  }

  if (details.kind === "unavailable") {
    return {
      ...details,
      status: 503,
      message: "Database is temporarily unavailable. Please try again shortly.",
    };
  }

  if (details.kind === "authentication") {
    return {
      ...details,
      status: 500,
      message: "Database authentication failed. Please contact support.",
    };
  }

  if (details.kind === "queryTimeout") {
    return {
      ...details,
      status: 504,
      message: "The database query timed out. Please try again shortly.",
    };
  }

  return {
    ...details,
    status: 500,
    message: fallbackMessage,
  };
}
