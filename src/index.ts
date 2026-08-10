import dotenv from "dotenv";
import type { PipedrivePerson } from "./types/pipedrive";
import inputData from "./mappings/inputData.json";
import mappings from "./mappings/mappings.json";

// Load environment variables from .env file
dotenv.config();

// Write your code 

// Get API key and company domain from environment variables
const apiKey = process.env.PIPEDRIVE_API_KEY;
const companyDomain = process.env.PIPEDRIVE_COMPANY_DOMAIN;

interface Mapping {
  pipedriveKey: string;
  inputKey: string;
}

interface SearchResponse {
  data?: {
    items?: {
      item: {
        id: number;
        name: string;
      };
    }[];
  };
}

interface PersonResponse {
  data: PipedrivePerson;
}
    
// Gets values from normal or nested paths like "phoneNumber.home"
const getValue = (
  data: Record<string, unknown>,
  path: string
): unknown => {
  return path.split(".").reduce<unknown>((value, key) => {
    if (value && typeof value === "object") {
      return (value as Record<string, unknown>)[key];
    }

    return undefined;
  }, data);
};

const syncPdPerson = async (): Promise<PipedrivePerson> => {
  try {
      // Write your code here
       if (!apiKey || !companyDomain) {
      throw new Error("Pipedrive API configuration is missing");
    }

    // Find which input field is mapped to Pipedrive's name
    const typedMappings = mappings as Mapping[];

const nameMapping = typedMappings.find(
      (mapping) => mapping.pipedriveKey === "name"
    );

    if (!nameMapping) {
      throw new Error("Name mapping is missing");
    }

    const personName = getValue(
  inputData as Record<string, unknown>,
  nameMapping.inputKey
);

if (typeof personName !== "string" || !personName.trim()) {
  throw new Error("Person name is missing");
}

    // Build person data using mappings.json
    const personData: Record<string, unknown> = {};

   for (const mapping of typedMappings) {
  const value = getValue(
  inputData as Record<string, unknown>,
  mapping.inputKey
);

  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    continue;
  }

  if (mapping.pipedriveKey === "email") {
    personData.emails = [
      {
        value: value,
        primary: true,
        label: "work",
      },
    ];
  } else if (mapping.pipedriveKey === "phone") {
    personData.phones = [
      {
        value: value,
        primary: true,
        label: "home",
      },
    ];
  } else {
    personData[mapping.pipedriveKey] = value;
  }
}

    const baseUrl =
      `https://${companyDomain}.pipedrive.com/api/v2`;

    // Search for an existing person using the mapped name
    const searchParams = new URLSearchParams({
      term: personName,
      fields: "name",
      exact_match: "true",
      api_token: apiKey,
    });

    const searchResponse = await fetch(
      `${baseUrl}/persons/search?${searchParams.toString()}`
    );

    if (!searchResponse.ok) {
      if (searchResponse.status === 401) {
        throw new Error("Invalid Pipedrive API key");
      }

      if (searchResponse.status === 429) {
        throw new Error("Pipedrive API rate limit exceeded");
      }

      throw new Error(
        `Failed to search person: ${searchResponse.status}`
      );
    }

    const searchResult =
  (await searchResponse.json()) as SearchResponse;

    const existingPerson =
      searchResult.data?.items?.[0];

    //if the person already exists
    if (existingPerson) {
      const updateResponse = await fetch(
        `${baseUrl}/persons/${existingPerson.item.id}?api_token=${apiKey}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(personData),
        }
      );

      if (!updateResponse.ok) {
        throw new Error(
          `Failed to update person: ${updateResponse.status}`
        );
      }

      const result =
  (await updateResponse.json()) as PersonResponse;

      return result.data;
    }

    //create a new person
    const createResponse = await fetch(
      `${baseUrl}/persons?api_token=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(personData),
      }
    );

    if (!createResponse.ok) {
      throw new Error(
        `Failed to create person: ${createResponse.status}`
      );
    }

    const result =
  (await createResponse.json()) as PersonResponse;

    return result.data;
  }catch (error) {
    if (error instanceof Error) {
        console.error(error.message);
    }

    throw error;
}
};

syncPdPerson()
  .then((pipedrivePerson) => {
    console.log(pipedrivePerson);
  })
  .catch((error) => {
    console.error(error);
  });
