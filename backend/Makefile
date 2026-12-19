# SAM copies the source somewhere else before it runs these targets, so the
# working directory is not this folder and the repo's node_modules, which sits
# one level up, is out of reach. Proved by running the same esbuild command by
# hand in the real folder, where it succeeds in under a second.
#
# So each target builds from THIS file's own directory, which is always the
# real backend/, and writes into $(ARTIFACTS_DIR), which SAM gives as an
# absolute path and then zips. The workspace package @saath-home/shared and the
# AWS SDK both resolve exactly as they do locally.
#
# Output is CommonJS on purpose: the handlers are small, the bundle is one
# file, and it avoids every ESM and require interop question in the runtime.
#
# Nothing is marked external. The Node 22 runtime ships only part of the AWS
# SDK, and client-scheduler, client-sesv2 and client-bedrock-runtime are not
# the parts it ships, so they travel with the bundle.

HERE := $(patsubst %/,%,$(dir $(abspath $(lastword $(MAKEFILE_LIST)))))
ESBUILD = npx --yes esbuild
FLAGS = --bundle --platform=node --target=node22 --format=cjs --sourcemap --log-level=warning

.PHONY: build-ApiFn build-FogCheckFn build-PreSignUpFn

build-ApiFn:
	cd $(HERE) && $(ESBUILD) src/api.ts $(FLAGS) --outfile=$(ARTIFACTS_DIR)/api.js

build-FogCheckFn:
	cd $(HERE) && $(ESBUILD) src/fogCheck.ts $(FLAGS) --outfile=$(ARTIFACTS_DIR)/fogCheck.js

build-PreSignUpFn:
	cd $(HERE) && $(ESBUILD) src/preSignUp.ts $(FLAGS) --outfile=$(ARTIFACTS_DIR)/preSignUp.js
