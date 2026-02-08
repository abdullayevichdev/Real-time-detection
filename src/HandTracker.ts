import { Hands, Results } from '@mediapipe/hands';

export class HandTracker {
    private hands: Hands;
    private videoElement: HTMLVideoElement;
    private onResultsCallback: (results: Results) => void;
    private stream: MediaStream | null = null;
    private isProcessing: boolean = false;
    private log: (msg: string) => void;

    constructor(videoElement: HTMLVideoElement, onResults: (results: Results) => void, logger: (msg: string) => void) {
        this.videoElement = videoElement;
        this.onResultsCallback = onResults;
        this.log = logger;

        this.log("Initializing AI Engine...");

        // Using a more specific and stable version of MediaPipe Hands
        this.hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`;
            }
        });

        this.hands.setOptions({
            maxNumHands: 1,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        this.hands.onResults((results) => {
            this.onResultsCallback(results);
        });
    }

    public async start() {
        this.log("Accessing Camera...");

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            throw new Error("Browser lacks Camera Support");
        }

        try {
            // Trying to get the best possible resolution for detection
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: "user"
                },
                audio: false
            });

            this.log("Stream connected.");
            this.videoElement.srcObject = this.stream;

            // Industrial-grade video readiness check
            await new Promise<void>((resolve, reject) => {
                const onReady = () => {
                    if (this.videoElement.videoWidth > 0) {
                        this.videoElement.play().then(() => {
                            this.log("Camera operational.");
                            this.startDetectionLoop();
                            resolve();
                        }).catch(reject);
                        cleanup();
                    }
                };

                const onError = (e: any) => {
                    this.log("Hardware Error: Check constraints.");
                    reject(e);
                    cleanup();
                };

                const cleanup = () => {
                    this.videoElement.removeEventListener('loadedmetadata', onReady);
                    this.videoElement.removeEventListener('loadeddata', onReady);
                    this.videoElement.removeEventListener('canplay', onReady);
                    this.videoElement.removeEventListener('error', onError);
                };

                this.videoElement.addEventListener('loadedmetadata', onReady);
                this.videoElement.addEventListener('loadeddata', onReady);
                this.videoElement.addEventListener('canplay', onReady);
                this.videoElement.addEventListener('error', onError);

                // Timeout as fallback
                setTimeout(() => {
                    if (this.videoElement.readyState >= 2) onReady();
                    else reject(new Error("Video initialization time-out."));
                }, 8000);
            });

        } catch (error: any) {
            this.log("Startup Failed: " + error.message);
            throw error;
        }
    }

    private startDetectionLoop() {
        this.isProcessing = true;
        const process = async () => {
            if (!this.isProcessing || this.videoElement.paused || this.videoElement.ended) {
                if (this.isProcessing) requestAnimationFrame(process);
                return;
            }

            try {
                // Only send frames if the video is actually generating them
                if (this.videoElement.readyState === this.videoElement.HAVE_ENOUGH_DATA) {
                    await this.hands.send({ image: this.videoElement });
                }
            } catch (e: any) {
                // Silent error for occasional frame skip, but log if persistent
                console.warn("Frame processing skipped", e);
            }

            requestAnimationFrame(process);
        };
        process();
    }

    public stop() {
        this.isProcessing = false;
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.videoElement.srcObject = null;
        }
        this.log("System stopped.");
    }
}
