# SAM's esbuild build method copies this folder somewhere else and runs
# `npm install` in the copy. `@saath-home/shared` is a workspace link, so
# outside the monorepo npm asks the public registry for it and gets a 404.
#
# The makefile method builds in place instead, with the repo's own node_modules
# one level up, so the workspace resolves exactly as it does locally. Each
# target writes a bundle into $(ARTIFACTS_DIR) and SAM zips what it finds there.
#
# Output is CommonJS on purpose: the handlers are small, the bundle is one file,
# and this avoids every ESM and require interop question in the runtime.
#
# Nothing is marked external. The Node 22 runtime ships only part of the AWS
# SDK, and client-scheduler, client-sesv2 and client-bedrock-runtime are not
# the parts it ships, so they travel with the bundle.

ESBUILD = npx --yes esbuild
FLAGS = --bundle --platform=node --target=node22 --format=cjs --sourcemap --log-level=warning

.PHONY: build-ApiFn build-FogCheckFn build-PreSignUpFn

build-ApiFn:
	$(ESBUILD) src/api.ts $(FLAGS) --outfile=$(ARTIFACTS_DIR)/api.js

build-FogCheckFn:
	$(ESBUILD) src/fogCheck.ts $(FLAGS) --outfile=$(ARTIFACTS_DIR)/fogCheck.js

build-PreSignUpFn:
	$(ESBUILD) src/preSignUp.ts $(FLAGS) --outfile=$(ARTIFACTS_DIR)/preSignUp.js
