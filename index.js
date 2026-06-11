#!/usr/bin/env node

require('dotenv').config();
const { OpenAI } = require('openai');
const { spawnSync } = require('child_process');
const fs = require('fs');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const tools = [
  {
    type: "function",
    function: {
      name: "process_payroll",
      description: "Process a payroll CSV file and send funds to each employee",
      parameters: {
        type: "object",
        properties: {
          filename: {
            type: "string",
            description: "The name of the CSV file to read, e.g. 'payroll.csv'"
          }
        },
        required: ["filename"]
      }
    }
  }
];

function executeCommand(args) {
  console.log(`\n> npx wallet-cli ${args.join(' ')}\n`);
  
  // Using spawnSync to execute transactions sequentially
  const npxCmd = /^win/.test(process.platform) ? 'npx.cmd' : 'npx';
  const child = spawnSync(npxCmd, ['wallet-cli', ...args], { stdio: 'inherit' });

  if (child.error) {
    console.error(`Error spawning command: ${child.error.message}`);
  } else if (child.status !== 0) {
    console.error(`Command failed with exit code ${child.status}`);
  } else {
    console.log(`\nCommand completed successfully.`);
  }
}

function processPayrollFile(filename) {
  if (!fs.existsSync(filename)) {
    console.error(`File not found: ${filename}`);
    return;
  }

  const content = fs.readFileSync(filename, 'utf8');
  const lines = content.split('\n').filter(line => line.trim() !== '');
  
  if (lines.length < 2) {
    console.error("CSV file is empty or only contains headers.");
    return;
  }

  // Skip header line
  for (let i = 1; i < lines.length; i++) {
    const [name, address, amount, currency] = lines[i].split(',').map(s => s.trim());
    
    if (!name || !address || !amount || !currency) {
      console.error(`Skipping invalid line: ${lines[i]}`);
      continue;
    }

    console.log(`\n---------------------------------------------------`);
    console.log(`Preparing payment for ${name}: ${amount} ${currency}`);
    console.log(`---------------------------------------------------`);
    
    executeCommand([
      'send', 
      '--currency', currency, 
      '--amount', amount, 
      '--recipient', address
    ]);
  }
  
  console.log(`\n✅ Payroll processing completed for ${lines.length - 1} employees.`);
}

async function main() {
  const userPrompt = process.argv.slice(2).join(' ');
  
  if (!userPrompt) {
    console.log("Usage: node index.js \"<your command>\"");
    console.log("Example: node index.js \"run the payroll from payroll.csv\"");
    process.exit(1);
  }

  console.log(`Analyzing request: "${userPrompt}"...`);

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "You are an AI Payroll Agent. Your job is to understand natural language instructions related to payroll and trigger the process_payroll function with the correct file name." },
        { role: "user", content: userPrompt }
      ],
      tools: tools,
      tool_choice: "auto",
    });

    const responseMessage = response.choices[0].message;
    const toolCalls = responseMessage.tool_calls;

    if (toolCalls && toolCalls.length > 0) {
      for (const toolCall of toolCalls) {
        const functionName = toolCall.function.name;
        const functionArgs = JSON.parse(toolCall.function.arguments);

        if (functionName === 'process_payroll') {
          console.log(`Intent: PROCESS PAYROLL from file ${functionArgs.filename}`);
          processPayrollFile(functionArgs.filename);
        }
      }
    } else {
      console.log("Could not understand the intent or no action required. LLM response:");
      console.log(responseMessage.content);
    }
  } catch (error) {
    console.error("Error calling OpenAI:", error.message);
  }
}

main();
