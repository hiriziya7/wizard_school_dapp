// ===== GUIDE START =====
// GUIDE: WHAT THIS FILE IS - This file is the TypeScript shape of the Anchor IDL. An IDL is a JSON-like map that tells frontend code which instructions, accounts, errors, and data fields the program has.
// GUIDE: WHAT YOU CHANGE HERE -
// GUIDE: - TO ADAPT: do not hand-edit the values below after changing the Rust program; regenerate them from Anchor and copy the generated output.
// GUIDE: - TO ADAPT: if the program name changes, update imports that reference `WizardSchoolDapp` in `app/src/anchor/useProgram.ts`.
// GUIDE: HOW IT CONNECTS - It mirrors the program in `programs/wizard_school_dapp/src/lib.rs`.
// GUIDE: HOW IT CONNECTS - `app/src/anchor/useProgram.ts` uses this type with `app/src/anchor/wizard_school_dapp.json` to build the Anchor client.
// ===== GUIDE END =====
/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/wizard_school_dapp.json`.
 */
export type WizardSchoolDapp = {
  // GUIDE: This address must match `declare_id!` in `programs/wizard_school_dapp/src/lib.rs` and `Anchor.toml`.
  "address": "DQyZuRjwEAu7S21rSSQSPyfZgjZybtqmkK86zEueVCSj",
  // GUIDE: Metadata describes the program for generated clients. It does not run on-chain logic.
  "metadata": {
    "name": "wizardSchoolDapp",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  // GUIDE: Each entry here is a callable instruction from the `#[program]` module in `programs/wizard_school_dapp/src/lib.rs`.
  // GUIDE: Discriminators are short byte tags Anchor uses to tell instructions and account types apart.
  "instructions": [
    {
      "name": "awardPoints",
      "discriminator": [
        7,
        146,
        136,
        192,
        102,
        71,
        93,
        106
      ],
      "accounts": [
        {
          "name": "school",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  99,
                  104,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "school.authority",
                "account": "school"
              }
            ]
          },
          "relations": [
            "house"
          ]
        },
        {
          "name": "house",
          "writable": true
        },
        {
          "name": "event",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  101,
                  118,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "school"
              },
              {
                "kind": "account",
                "path": "school.eventCount",
                "account": "school"
              }
            ]
          }
        },
        {
          "name": "authority",
          "writable": true,
          "signer": true,
          "relations": [
            "school"
          ]
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "reason",
          "type": "string"
        },
        {
          "name": "professor",
          "type": "string"
        }
      ]
    },
    {
      "name": "closeCompetition",
      "discriminator": [
        49,
        166,
        127,
        67,
        43,
        108,
        132,
        96
      ],
      "accounts": [
        {
          "name": "school",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  99,
                  104,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "school.authority",
                "account": "school"
              }
            ]
          },
          "relations": [
            "winningHouse"
          ]
        },
        {
          "name": "winningHouse"
        },
        {
          "name": "authority",
          "writable": true,
          "signer": true,
          "relations": [
            "school"
          ]
        }
      ],
      "args": []
    },
    {
      "name": "createHouse",
      "discriminator": [
        11,
        92,
        141,
        8,
        128,
        45,
        64,
        89
      ],
      "accounts": [
        {
          "name": "school",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  99,
                  104,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "school.authority",
                "account": "school"
              }
            ]
          }
        },
        {
          "name": "house",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  104,
                  111,
                  117,
                  115,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "school"
              },
              {
                "kind": "arg",
                "path": "name"
              }
            ]
          }
        },
        {
          "name": "authority",
          "writable": true,
          "signer": true,
          "relations": [
            "school"
          ]
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "name",
          "type": "string"
        }
      ]
    },
    {
      "name": "deductPoints",
      "discriminator": [
        220,
        164,
        202,
        189,
        235,
        151,
        125,
        245
      ],
      "accounts": [
        {
          "name": "school",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  99,
                  104,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "school.authority",
                "account": "school"
              }
            ]
          },
          "relations": [
            "house"
          ]
        },
        {
          "name": "house",
          "writable": true
        },
        {
          "name": "event",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  101,
                  118,
                  101,
                  110,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "school"
              },
              {
                "kind": "account",
                "path": "school.eventCount",
                "account": "school"
              }
            ]
          }
        },
        {
          "name": "authority",
          "writable": true,
          "signer": true,
          "relations": [
            "school"
          ]
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "reason",
          "type": "string"
        },
        {
          "name": "professor",
          "type": "string"
        }
      ]
    },
    {
      "name": "initializeSchool",
      "discriminator": [
        143,
        96,
        246,
        21,
        93,
        250,
        28,
        111
      ],
      "accounts": [
        {
          "name": "school",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  99,
                  104,
                  111,
                  111,
                  108
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        },
        {
          "name": "authority",
          "writable": true,
          "signer": true
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "name",
          "type": "string"
        }
      ]
    }
  ],
  // GUIDE: These are the on-chain account types the frontend can fetch through `program.account.*`.
  "accounts": [
    {
      "name": "house",
      "discriminator": [
        21,
        145,
        94,
        109,
        254,
        199,
        210,
        151
      ]
    },
    {
      "name": "pointEvent",
      "discriminator": [
        64,
        53,
        76,
        90,
        73,
        207,
        224,
        175
      ]
    },
    {
      "name": "school",
      "discriminator": [
        44,
        201,
        32,
        239,
        127,
        232,
        21,
        86
      ]
    }
  ],
  // GUIDE: These errors come from `SchoolError` in `programs/wizard_school_dapp/src/lib.rs` and are shown by `getErrorMessage` in `app/src/app/page.tsx`.
  "errors": [
    {
      "code": 6000,
      "name": "emptyName",
      "msg": "Name cannot be empty."
    },
    {
      "code": 6001,
      "name": "nameTooLong",
      "msg": "Name exceeds the maximum length."
    },
    {
      "code": 6002,
      "name": "unauthorized",
      "msg": "Only the school authority can perform this action."
    },
    {
      "code": 6003,
      "name": "reasonTooLong",
      "msg": "Reason exceeds the maximum length."
    },
    {
      "code": 6004,
      "name": "profTooLong",
      "msg": "Professor name exceeds the maximum length."
    },
    {
      "code": 6005,
      "name": "badAmount",
      "msg": "Point amount must be positive and within bounds."
    },
    {
      "code": 6006,
      "name": "closed",
      "msg": "The competition is closed; no further point changes."
    },
    {
      "code": 6007,
      "name": "houseWrongSchool",
      "msg": "This house does not belong to the supplied school."
    },
    {
      "code": 6008,
      "name": "overflow",
      "msg": "Points total would overflow."
    },
    {
      "code": 6009,
      "name": "underflow",
      "msg": "Points total would go below zero."
    }
  ],
  // GUIDE: These type layouts tell the client how to decode account data after fetching it from Solana.
  // GUIDE: TO ADAPT: when Rust account fields change, regenerate this file so these layouts stay correct.
  "types": [
    {
      "name": "house",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "school",
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "points",
            "type": "u64"
          },
          {
            "name": "eventsCount",
            "type": "u32"
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "pointEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "school",
            "type": "pubkey"
          },
          {
            "name": "house",
            "type": "pubkey"
          },
          {
            "name": "pointsDelta",
            "type": "i64"
          },
          {
            "name": "reason",
            "type": "string"
          },
          {
            "name": "professor",
            "type": "string"
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "eventIndex",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "school",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "authority",
            "type": "pubkey"
          },
          {
            "name": "name",
            "type": "string"
          },
          {
            "name": "isClosed",
            "type": "bool"
          },
          {
            "name": "houseCount",
            "type": "u32"
          },
          {
            "name": "eventCount",
            "type": "u64"
          },
          {
            "name": "winningHouse",
            "type": "pubkey"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    }
  ]
};
