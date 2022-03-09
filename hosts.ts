// v1:
const v1 = {
    "version": "2.0",
    "logging": {
      "fileLoggingMode": "always",
      "applicationInsights": {
        "samplingSettings": {
          "isEnabled": true
        }
      },
      "console": {
        "isEnabled": true,
        "DisableColors": true
      },
      "logLevel": {
        "default": "Debug",
        "Host.Results": "Debug"
      }
    },
    "retry": {
      "strategy": "fixedDelay",
      "delayInterval": "00:01:00",
      "maxRetryCount": -1
    },
    "extensionBundle": {
      "id": "Microsoft.Azure.Functions.ExtensionBundle",
      "version": "[2.*, 3.0.0)"
    },
    "extensions": {
      "serviceBus": {
        "messageHandlerOptions": {
          "maxConcurrentCalls": 10
        }
      }
    }
  }

  const v2 = {
    "version": "2.0",
    "logging": {
      "fileLoggingMode": "always",
      "logLevel": {
        "default": "Debug",
        "Host.Results": "Debug",
        "Function": "Debug",
        "Function.HandleInContactCallFunction": "Error",
        "Host.Aggregator": "Debug"
      }
    },
    "retry": {
      "strategy": "fixedDelay",
      "delayInterval": "00:01:00",
      "maxRetryCount": -1
    },
    "extensionBundle": {
      "id": "Microsoft.Azure.Functions.ExtensionBundle",
      "version": "[2.*, 3.0.0)"
    },
    "extensions": {
      "serviceBus": {
        "messageHandlerOptions": {
          "maxConcurrentCalls": 10
        }
      }
    }
  }