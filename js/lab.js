/* Fôlego Final — WebXR Meta Quest 3 (Carregamento Garantido + Fundo Opaco + Bordas Redondas Reais + Áudio PT-BR) */
(function () {
    'use strict';

    window.enterVRMode = function () {
        if (window.VoiceNarrator) VoiceNarrator.stop();
        const scene = document.querySelector('a-scene');
        if (scene && scene.enterVR) scene.enterVR();
    };

    window.exitVRMode = function () {
        const scene = document.querySelector('a-scene');
        if (scene && Lab.isInVR()) scene.exitVR();
    };

    window.setHoldAction = function (active) {
        Lab.pcActionPressed = Boolean(active) && Boolean(Lab.held);
        const btn = document.getElementById('btn-action-item');
        if (btn) btn.classList.toggle('active-hold', Lab.pcActionPressed);
        updateVRButtonsCanvas(true);
    };

    function drawRoundRect(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
        const words = String(text || '').split(' ');
        let line = '';
        let currentY = y;

        for (let i = 0; i < words.length; i++) {
            const testLine = line + words[i] + ' ';
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth && i > 0) {
                ctx.fillText(line.trim(), x, currentY);
                line = words[i] + ' ';
                currentY += lineHeight;
            } else {
                line = testLine;
            }
        }
        if (line.trim()) {
            ctx.fillText(line.trim(), x, currentY);
        }
        return currentY;
    }

    function createRoundedBackplate(width, height, radius, fillColor = 0x020617, borderColor = 0x38bdf8, renderOrder = 994) {
        const group = new THREE.Group();

        const makeShape = (w, h, r) => {
            const s = new THREE.Shape();
            const x = -w / 2;
            const y = -h / 2;
            const rad = Math.min(r, w / 2, h / 2);
            s.moveTo(x + rad, y);
            s.lineTo(x + w - rad, y);
            s.quadraticCurveTo(x + w, y, x + w, y + rad);
            s.lineTo(x + w, y + h - rad);
            s.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
            s.lineTo(x + rad, y + h);
            s.quadraticCurveTo(x, y + h, x, y + h - rad);
            s.lineTo(x, y + rad);
            s.quadraticCurveTo(x, y, x + rad, y);
            return s;
        };

        const borderGeom = new THREE.ShapeGeometry(makeShape(width, height, radius), 24);
        const borderMat = new THREE.MeshBasicMaterial({
            color: borderColor,
            transparent: false,
            opacity: 1.0,
            depthTest: false,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        const borderMesh = new THREE.Mesh(borderGeom, borderMat);
        borderMesh.renderOrder = renderOrder;
        borderMesh.frustumCulled = false;
        borderMesh.position.z = -0.004;
        borderMesh.userData.isBackplateMesh = true;
        group.add(borderMesh);

        const pad = 0.007;
        const innerGeom = new THREE.ShapeGeometry(makeShape(width - pad * 2, height - pad * 2, Math.max(0.005, radius - pad)), 24);
        const innerMat = new THREE.MeshBasicMaterial({
            color: fillColor,
            transparent: false,
            opacity: 1.0,
            depthTest: false,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        const innerMesh = new THREE.Mesh(innerGeom, innerMat);
        innerMesh.renderOrder = renderOrder + 1;
        innerMesh.frustumCulled = false;
        innerMesh.position.z = -0.002;
        innerMesh.userData.isBackplateMesh = true;
        innerMesh.userData.isInnerFill = true;
        group.add(innerMesh);

        return group;
    }

    function ensureBackplateOnEntity(el, width, height, radius, fillColor = 0x020617, borderColor = 0x38bdf8, renderOrder = 994) {
        if (!el || !el.object3D) return;
        if (el.userData && el.userData.hasBackplate) return;
        const plate = createRoundedBackplate(width, height, radius, fillColor, borderColor, renderOrder);
        el.object3D.add(plate);
        if (!el.userData) el.userData = {};
        el.userData.hasBackplate = true;
    }

    function applyCanvasToPlane(planeEl, texture, renderOrder = 996, isHud = true, solidOpaque = false) {
        if (!planeEl || !texture) return;
        texture.needsUpdate = true;

        const applyMat = () => {
            if (!planeEl.object3D) return;
            planeEl.object3D.traverse((node) => {
                if (node.isMesh && !node.userData.isBackplateMesh) {
                    if (isHud) {
                        node.renderOrder = renderOrder;
                        node.frustumCulled = false;
                    }
                    if (!node.userData.customCanvasMat) {
                        node.material = new THREE.MeshBasicMaterial({
                            map: texture,
                            color: 0xffffff,
                            transparent: !solidOpaque,
                            opacity: 1.0,
                            depthTest: !isHud,
                            depthWrite: !isHud,
                            side: THREE.DoubleSide
                        });
                        node.userData.customCanvasMat = true;
                    } else {
                        node.material.transparent = !solidOpaque;
                        node.material.opacity = 1.0;
                        if (node.material.map !== texture) {
                            node.material.map = texture;
                        }
                        node.material.needsUpdate = true;
                    }
                }
            });
        };

        applyMat();
        if (!planeEl.dataset.matHooked) {
            planeEl.dataset.matHooked = 'true';
            planeEl.addEventListener('object3dset', applyMat);
        }
    }

    const INTRO_SPEECH_TEXT = 'Por trás do vapor doce, o que realmente chega ao seu pulmão? Bem-vindo à Unidade de Pneumologia. Nesta simulação, você vai assumir o papel de investigador clínico para observar de perto o impacto real do cigarro eletrônico, o vape pod, no sistema respiratório. Primeiro: Compare os dois pulmões. Pegue o pulmão saudável e o pulmão danificado na bancada e teste como cada um consegue inflar. Segundo: Analise o Vape Pod. Acione o dispositivo para visualizar o aerossol carregado de nicotina, substâncias irritantes e metais pesados. Terceiro: Descubra o diagnóstico. Acompanhe as explicações do Professor Silva e veja por que a perda de elasticidade pulmonar tira o fôlego.';

    function ensureDesktopIntroOverlay() {
        if (Lab.introDismissed || Lab.isInVR()) return;
        let overlay = document.getElementById('folego-intro-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'folego-intro-overlay';
            overlay.style.cssText = `
                position: fixed;
                inset: 0;
                z-index: 99999;
                background: #020617;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 24px;
                font-family: 'Inter', system-ui, -apple-system, sans-serif;
                color: #f8fafc;
            `;
            overlay.innerHTML = `
                <div style="
                    max-width: 720px;
                    width: 100%;
                    background: #040d1a;
                    border: 2px solid #38bdf8;
                    border-radius: 24px;
                    padding: 36px 40px;
                    box-shadow: 0 25px 60px rgba(0, 0, 0, 0.9);
                ">
                    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 16px;">
                        <div style="
                            display: inline-block;
                            padding: 6px 14px;
                            border-radius: 999px;
                            background: #0c2d48;
                            border: 1px solid #38bdf8;
                            color: #38bdf8;
                            font-size: 12px;
                            font-weight: 700;
                            letter-spacing: 0.08em;
                        ">FÔLEGO FINAL · EXPERIÊNCIA INTERATIVA</div>

                        <button id="btn-listen-folego-intro" type="button" style="
                            padding: 7px 14px;
                            border-radius: 999px;
                            background: #0f766e;
                            border: 1px solid #5eead4;
                            color: #ffffff;
                            font-size: 13px;
                            font-weight: 700;
                            cursor: pointer;
                            display: inline-flex;
                            align-items: center;
                            gap: 6px;
                        ">🔊 Ouvir Introdução</button>
                    </div>

                    <h1 style="
                        margin: 0 0 14px 0;
                        font-size: 30px;
                        line-height: 1.2;
                        font-weight: 800;
                        color: #ffffff;
                    ">Por trás do vapor doce, o que realmente chega ao seu pulmão?</h1>

                    <p style="
                        margin: 0 0 22px 0;
                        font-size: 16px;
                        line-height: 1.6;
                        color: #e2e8f0;
                    ">
                        Bem-vindo à <strong>Unidade de Pneumologia</strong>. Nesta simulação, você vai assumir o papel de investigador clínico para observar de perto o impacto real do cigarro eletrônico (vape pod) no sistema respiratório.
                    </p>

                    <div style="
                        display: grid;
                        gap: 12px;
                        margin-bottom: 26px;
                    ">
                        <div style="background: #0b162c; border-left: 4px solid #34d399; padding: 12px 16px; border-radius: 10px;">
                            <strong style="color: #34d399; display: block; font-size: 14px; margin-bottom: 2px;">1. Compare os dois pulmões</strong>
                            <span style="color: #f1f5f9; font-size: 14px;">Pegue o pulmão saudável e o pulmão danificado na bancada e teste como cada um consegue inflar.</span>
                        </div>
                        <div style="background: #0b162c; border-left: 4px solid #38bdf8; padding: 12px 16px; border-radius: 10px;">
                            <strong style="color: #38bdf8; display: block; font-size: 14px; margin-bottom: 2px;">2. Analise o Vape Pod</strong>
                            <span style="color: #f1f5f9; font-size: 14px;">Acione o dispositivo para visualizar o aerossol carregado de nicotina, substâncias irritantes e metais pesados.</span>
                        </div>
                        <div style="background: #0b162c; border-left: 4px solid #fbbf24; padding: 12px 16px; border-radius: 10px;">
                            <strong style="color: #fbbf24; display: block; font-size: 14px; margin-bottom: 2px;">3. Descubra o diagnóstico</strong>
                            <span style="color: #f1f5f9; font-size: 14px;">Acompanhe as explicações do Prof. Silva e veja por que a perda de elasticidade pulmonar tira o fôlego.</span>
                        </div>
                    </div>

                    <div style="
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
                        gap: 14px;
                    ">
                        <button id="btn-start-folego-intro" type="button" style="
                            width: 100%;
                            padding: 15px 20px;
                            border: 2px solid #7dd3fc;
                            border-radius: 14px;
                            background: #0284c7;
                            color: #ffffff;
                            font-size: 16px;
                            font-weight: 700;
                            cursor: pointer;
                        ">🖥️ Começar no PC</button>

                        <button id="btn-start-folego-vr" type="button" style="
                            width: 100%;
                            padding: 15px 20px;
                            border: 2px solid #5eead4;
                            border-radius: 14px;
                            background: #0d9488;
                            color: #ffffff;
                            font-size: 16px;
                            font-weight: 700;
                            cursor: pointer;
                        ">🥽 Entrar no Modo VR</button>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);
            const btn = document.getElementById('btn-start-folego-intro');
            if (btn) {
                btn.addEventListener('click', () => {
                    VoiceNarrator.unlock();
                    VoiceNarrator.stop();
                    Lab.dismissIntro();
                });
            }
            const vrBtn = document.getElementById('btn-start-folego-vr');
            if (vrBtn) {
                vrBtn.addEventListener('click', () => {
                    VoiceNarrator.unlock();
                    window.enterVRMode();
                });
            }
            const listenBtn = document.getElementById('btn-listen-folego-intro');
            if (listenBtn) {
                listenBtn.addEventListener('click', () => {
                    VoiceNarrator.unlock();
                    VoiceNarrator.toggle(INTRO_SPEECH_TEXT, 'intro', (speaking) => {
                        listenBtn.textContent = speaking ? '⏹ Parar Leitura' : '🔊 Ouvir Introdução';
                    });
                });
            }
        }
        overlay.style.display = 'flex';
    }

    function resolveInteractableRoot(el) {
        let cur = el;
        while (cur) {
            if (cur.hasAttribute && cur.hasAttribute('lab-grabbable')) return cur;
            if (
                cur.id === 'vr-welcome-canvas-plane' ||
                cur.id === 'vr-pill-canvas-plane' ||
                cur.id === 'vr-btn-action-plane' ||
                cur.id === 'vr-btn-return-plane' ||
                cur.id === 'tv-screen-lungs' ||
                cur.id === 'tv-screen-body'
            ) {
                return cur;
            }
            cur = cur.parentEl;
        }
        return el;
    }

    function ensureVRHandControllersNoLaser() {
        const scene = document.getElementById('main-scene') || document.querySelector('a-scene');
        if (!scene) return;

        let rig = document.getElementById('rig');
        if (!rig) {
            const cam = document.getElementById('main-camera') || scene.querySelector('[camera]');
            rig = cam && cam.parentElement && cam.parentElement !== scene ? cam.parentElement : scene;
        }

        if (!rig.hasAttribute('quest3-controller-manager')) {
            rig.setAttribute('quest3-controller-manager', '');
        }

        ['left', 'right'].forEach((hand) => {
            const id = `${hand}-hand`;
            let handEl = document.getElementById(id);
            if (!handEl) {
                handEl = document.createElement('a-entity');
                handEl.setAttribute('id', id);
                rig.appendChild(handEl);
            }

            if (handEl.hasAttribute('laser-controls')) handEl.removeAttribute('laser-controls');
            if (handEl.hasAttribute('raycaster')) handEl.removeAttribute('raycaster');
            if (handEl.hasAttribute('line')) handEl.removeAttribute('line');
            handEl.setAttribute('oculus-touch-controls', `hand: ${hand}; model: true`);

            if (!handEl.dataset.gripEventsBound) {
                handEl.dataset.gripEventsBound = 'true';

                handEl.addEventListener('gripdown', () => {
                    VoiceNarrator.unlock();
                    if (!Lab.isInVR()) return;
                    if (!Lab.gameStarted) {
                        VoiceNarrator.stop();
                        Lab.startVRGame();
                        return;
                    }
                    if (!Lab.held) {
                        Lab.tryGrabFromCenterReticle();
                    } else {
                        window.dropHeld();
                    }
                });

                handEl.addEventListener('xbuttondown', () => {
                    VoiceNarrator.unlock();
                    if (!Lab.isInVR()) return;
                    if (!Lab.gameStarted) {
                        VoiceNarrator.toggle(INTRO_SPEECH_TEXT, 'intro');
                    } else if (RobotTutor && RobotTutor.currentText) {
                        VoiceNarrator.toggle(RobotTutor.currentText, 'tutor');
                    }
                    Lab.haptic(0.4, 35);
                });

                handEl.addEventListener('ybuttondown', () => {
                    VoiceNarrator.unlock();
                    if (!Lab.isInVR()) return;
                    if (Lab.held) {
                        window.dropHeld();
                        Lab.haptic(0.5, 45);
                    }
                });

                handEl.addEventListener('abuttondown', () => {
                    VoiceNarrator.unlock();
                    if (!Lab.isInVR()) return;
                    if (!Lab.gameStarted) {
                        VoiceNarrator.stop();
                        Lab.startVRGame();
                    } else {
                        RobotTutor.triggerPrimaryAction();
                    }
                    Lab.haptic(0.4, 35);
                });

                handEl.addEventListener('bbuttondown', () => {
                    VoiceNarrator.unlock();
                    if (!Lab.isInVR()) return;
                    if (Lab.gameStarted) {
                        RobotTutor.triggerSecondaryAction();
                        Lab.haptic(0.35, 30);
                    }
                });

                handEl.addEventListener('triggerdown', () => {
                    VoiceNarrator.unlock();
                    if (!Lab.isInVR()) return;
                    if (!Lab.gameStarted) {
                        const hoveredIntro = resolveInteractableRoot(Lab.vrGazeTarget);
                        if (hoveredIntro && hoveredIntro.id === 'vr-welcome-canvas-plane') {
                            const gazeCursor = document.getElementById('vr-gaze-cursor');
                            const rayComp = gazeCursor && gazeCursor.components && gazeCursor.components.raycaster;
                            const intersection = rayComp && rayComp.getIntersection ? rayComp.getIntersection(hoveredIntro) : null;
                            hoveredIntro.emit('click', { vrHand: hand, intersection }, false);
                            return;
                        }
                        VoiceNarrator.stop();
                        Lab.startVRGame();
                        return;
                    }
                    const hovered = resolveInteractableRoot(Lab.vrGazeTarget);
                    if (hovered && !hovered.hasAttribute('lab-grabbable')) {
                        const gazeCursor = document.getElementById('vr-gaze-cursor');
                        const rayComp = gazeCursor && gazeCursor.components && gazeCursor.components.raycaster;
                        const intersection = rayComp && rayComp.getIntersection ? rayComp.getIntersection(hovered) : null;
                        hovered.emit('mousedown', { vrHand: hand, intersection }, false);
                        hovered.emit('click', { vrHand: hand, intersection }, false);
                    }
                });
            }
        });
    }

    function ensureVRHudEntities() {
        const scene = document.getElementById('main-scene') || document.querySelector('a-scene');
        const cam = document.getElementById('main-camera') || (scene && scene.querySelector('[camera]'));
        if (!cam || !scene) return;

        ensureVRHandControllersNoLaser();

        let gazeCursor = document.getElementById('vr-gaze-cursor');
        if (!gazeCursor) {
            gazeCursor = document.createElement('a-entity');
            gazeCursor.setAttribute('id', 'vr-gaze-cursor');
            gazeCursor.setAttribute('position', '0 0 -1.25');
            gazeCursor.setAttribute('raycaster', 'objects: .gaze-target; recursive: false; far: 14; interval: 140');
            cam.appendChild(gazeCursor);

            const ring = document.createElement('a-ring');
            ring.setAttribute('id', 'vr-reticle-ring');
            ring.setAttribute('radius-inner', '0.011');
            ring.setAttribute('radius-outer', '0.017');
            ring.setAttribute('material', 'shader: flat; color: #ffffff; depthTest: false; depthWrite: false');
            gazeCursor.appendChild(ring);

            const dot = document.createElement('a-circle');
            dot.setAttribute('id', 'vr-reticle-dot');
            dot.setAttribute('radius', '0.005');
            dot.setAttribute('material', 'shader: flat; color: #38bdf8; depthTest: false; depthWrite: false');
            gazeCursor.appendChild(dot);
        } else if (gazeCursor.parentElement !== cam) {
            cam.appendChild(gazeCursor);
        }

        let lazyAnchor = document.getElementById('vr-lazy-hud-anchor');
        if (!lazyAnchor) {
            lazyAnchor = document.createElement('a-entity');
            lazyAnchor.setAttribute('id', 'vr-lazy-hud-anchor');
            lazyAnchor.setAttribute('vr-lazy-hud-follow', '');
            scene.appendChild(lazyAnchor);
        }

        // 1. Tela Inicial ("Por trás do vapor doce...") — Fundo preto sólido
        let welcomeModal = document.getElementById('vr-welcome-modal');
        if (!welcomeModal) {
            welcomeModal = document.createElement('a-entity');
            welcomeModal.setAttribute('id', 'vr-welcome-modal');
            lazyAnchor.appendChild(welcomeModal);
        } else if (welcomeModal.parentElement !== lazyAnchor) {
            lazyAnchor.appendChild(welcomeModal);
        }
        welcomeModal.setAttribute('position', '0 0.02 -1.62');
        welcomeModal.setAttribute('rotation', '0 0 0');
        welcomeModal.setAttribute('scale', '1 1 1');

        let welcomePlane = document.getElementById('vr-welcome-canvas-plane');
        if (!welcomePlane) {
            welcomePlane = document.createElement('a-plane');
            welcomePlane.setAttribute('id', 'vr-welcome-canvas-plane');
            welcomeModal.appendChild(welcomePlane);
        } else if (welcomePlane.parentElement !== welcomeModal) {
            welcomeModal.appendChild(welcomePlane);
        }
        welcomePlane.setAttribute('position', '0 0 0');
        welcomePlane.setAttribute('rotation', '0 0 0');
        welcomePlane.setAttribute('width', '1.78');
        welcomePlane.setAttribute('height', '1.42');
        welcomePlane.classList.add('interactable', 'gaze-target');

        if (!welcomePlane.dataset.introBound) {
            welcomePlane.dataset.introBound = 'true';
            welcomePlane.addEventListener('raycaster-intersected', () => {
                Lab.vrGazeTarget = welcomePlane;
                setReticleHighlight(true);
            });
            welcomePlane.addEventListener('raycaster-intersected-cleared', () => {
                if (Lab.vrGazeTarget === welcomePlane) {
                    Lab.vrGazeTarget = null;
                    setReticleHighlight(false);
                }
            });
            const onWelcomeClick = (ev) => {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                VoiceNarrator.unlock();
                if (Lab.isInVR() && !Lab.gameStarted) {
                    const uv = ev && ev.detail && ev.detail.intersection && ev.detail.intersection.uv;
                    if (uv && uv.y > 0.85 && uv.x > 0.62) {
                        VoiceNarrator.toggle(INTRO_SPEECH_TEXT, 'intro');
                        Lab.haptic(0.35, 30);
                        return;
                    }
                    VoiceNarrator.stop();
                    Lab.startVRGame();
                }
            };
            welcomePlane.addEventListener('mousedown', onWelcomeClick);
            welcomePlane.addEventListener('click', onWelcomeClick);
        }

        // 2. Barra Superior de Status no VR — Borda redonda real
        let vrTopBar = document.getElementById('vr-top-status-bar');
        if (!vrTopBar) {
            vrTopBar = document.createElement('a-plane');
            vrTopBar.setAttribute('id', 'vr-top-status-bar');
            lazyAnchor.appendChild(vrTopBar);
        } else if (vrTopBar.parentElement !== lazyAnchor) {
            lazyAnchor.appendChild(vrTopBar);
        }
        vrTopBar.setAttribute('width', '2.05');
        vrTopBar.setAttribute('height', '0.135');
        vrTopBar.setAttribute('position', '0 0.66 -1.58');
        vrTopBar.setAttribute('rotation', '10 0 0');
        vrTopBar.setAttribute('scale', '1 1 1');
        ensureBackplateOnEntity(vrTopBar, 2.05, 0.135, 0.067, 0x020617, 0x38bdf8, 994);

        // 3. Caixa do Prof. Silva no VR
        let bottomHudGroup = document.getElementById('vr-bottom-hud-group');
        if (!bottomHudGroup) {
            bottomHudGroup = document.createElement('a-entity');
            bottomHudGroup.setAttribute('id', 'vr-bottom-hud-group');
            lazyAnchor.appendChild(bottomHudGroup);
        } else if (bottomHudGroup.parentElement !== lazyAnchor) {
            lazyAnchor.appendChild(bottomHudGroup);
        }
        bottomHudGroup.setAttribute('position', '-0.22 -0.42 -1.55');
        bottomHudGroup.setAttribute('rotation', '-10 0 0');
        bottomHudGroup.setAttribute('scale', '1 1 1');

        let pillPlane = document.getElementById('vr-pill-canvas-plane');
        if (!pillPlane) {
            pillPlane = document.createElement('a-plane');
            pillPlane.setAttribute('id', 'vr-pill-canvas-plane');
            bottomHudGroup.appendChild(pillPlane);
        } else if (pillPlane.parentElement !== bottomHudGroup) {
            bottomHudGroup.appendChild(pillPlane);
        }
        pillPlane.setAttribute('position', '0 0 0');
        pillPlane.setAttribute('rotation', '0 0 0');
        pillPlane.setAttribute('width', '1.56');
        pillPlane.setAttribute('height', '0.47');
        pillPlane.classList.add('interactable', 'gaze-target');

        if (!pillPlane.dataset.audioBound) {
            pillPlane.dataset.audioBound = 'true';
            pillPlane.addEventListener('raycaster-intersected', () => {
                Lab.vrGazeTarget = pillPlane;
                setReticleHighlight(true);
            });
            pillPlane.addEventListener('raycaster-intersected-cleared', () => {
                if (Lab.vrGazeTarget === pillPlane) {
                    Lab.vrGazeTarget = null;
                    setReticleHighlight(false);
                }
            });
            const handlePillClick = (ev) => {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                VoiceNarrator.unlock();
                if (!Lab.gameStarted) {
                    Lab.startVRGame();
                    return;
                }
                const uv = ev && ev.detail && ev.detail.intersection && ev.detail.intersection.uv;
                if (uv && uv.y < 0.36) {
                    if (uv.x < 0.36) {
                        RobotTutor.triggerPrimaryAction();
                    } else if (uv.x < 0.56) {
                        RobotTutor.triggerSecondaryAction();
                    } else if (RobotTutor && RobotTutor.currentText) {
                        VoiceNarrator.toggle(RobotTutor.currentText, 'tutor');
                    }
                    Lab.haptic(0.35, 30);
                    return;
                }
                if (RobotTutor && RobotTutor.currentText) {
                    VoiceNarrator.toggle(RobotTutor.currentText, 'tutor');
                    Lab.haptic(0.35, 30);
                }
            };
            pillPlane.addEventListener('mousedown', handlePillClick);
            pillPlane.addEventListener('click', handlePillClick);
        }

        // 4. Botões Azuis grandes à direita — Borda redonda real
        let vrFloatingActions = document.getElementById('vr-floating-actions');
        if (!vrFloatingActions) {
            vrFloatingActions = document.createElement('a-entity');
            vrFloatingActions.setAttribute('id', 'vr-floating-actions');
            lazyAnchor.appendChild(vrFloatingActions);
        } else if (vrFloatingActions.parentElement !== lazyAnchor) {
            lazyAnchor.appendChild(vrFloatingActions);
        }
        vrFloatingActions.setAttribute('position', '0.88 -0.45 -1.55');
        vrFloatingActions.setAttribute('rotation', '-10 -12 0');
        vrFloatingActions.setAttribute('scale', '1 1 1');

        let actionPlane = document.getElementById('vr-btn-action-plane');
        let actionBtn = document.getElementById('vr-btn-action');
        if (!actionBtn) {
            actionBtn = document.createElement('a-entity');
            actionBtn.setAttribute('id', 'vr-btn-action');
            vrFloatingActions.appendChild(actionBtn);
        }
        actionBtn.setAttribute('position', '0 0.082 0');
        actionBtn.setAttribute('rotation', '0 0 0');

        if (!actionPlane) {
            actionPlane = document.createElement('a-plane');
            actionPlane.setAttribute('id', 'vr-btn-action-plane');
            actionBtn.appendChild(actionPlane);
        } else if (actionPlane.parentElement !== actionBtn) {
            actionBtn.appendChild(actionPlane);
        }
        actionPlane.setAttribute('position', '0 0 0.004');
        actionPlane.setAttribute('rotation', '0 0 0');
        actionPlane.setAttribute('width', '0.68');
        actionPlane.setAttribute('height', '0.135');
        actionPlane.classList.add('interactable', 'gaze-target');
        ensureBackplateOnEntity(actionPlane, 0.68, 0.135, 0.067, 0x0284c7, 0x7dd3fc, 995);

        if (!actionPlane.dataset.bound) {
            actionPlane.dataset.bound = 'true';
            actionPlane.addEventListener('raycaster-intersected', () => {
                Lab.vrGazeTarget = actionBtn;
                setReticleHighlight(true);
                updateVRButtonsCanvas(true);
            });
            actionPlane.addEventListener('raycaster-intersected-cleared', () => {
                if (Lab.vrGazeTarget === actionBtn) {
                    Lab.vrGazeTarget = null;
                    Lab.vrButtonActionPressed = false;
                    setReticleHighlight(false);
                    updateVRButtonsCanvas(true);
                }
            });
            actionPlane.addEventListener('mousedown', (ev) => {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                if (Lab.held) {
                    Lab.vrButtonActionPressed = true;
                    updateVRButtonsCanvas(true);
                }
            });
            actionPlane.addEventListener('mouseup', () => {
                Lab.vrButtonActionPressed = false;
                updateVRButtonsCanvas(true);
            });
        }

        let returnPlane = document.getElementById('vr-btn-return-plane');
        let returnBtn = document.getElementById('vr-btn-return');
        if (!returnBtn) {
            returnBtn = document.createElement('a-entity');
            returnBtn.setAttribute('id', 'vr-btn-return');
            vrFloatingActions.appendChild(returnBtn);
        }
        returnBtn.setAttribute('position', '0 -0.082 0');
        returnBtn.setAttribute('rotation', '0 0 0');

        if (!returnPlane) {
            returnPlane = document.createElement('a-plane');
            returnPlane.setAttribute('id', 'vr-btn-return-plane');
            returnBtn.appendChild(returnPlane);
        } else if (returnPlane.parentElement !== returnBtn) {
            returnBtn.appendChild(returnPlane);
        }
        returnPlane.setAttribute('position', '0 0 0.004');
        returnPlane.setAttribute('rotation', '0 0 0');
        returnPlane.setAttribute('width', '0.68');
        returnPlane.setAttribute('height', '0.135');
        returnPlane.classList.add('interactable', 'gaze-target');
        ensureBackplateOnEntity(returnPlane, 0.68, 0.135, 0.067, 0x0369a1, 0x38bdf8, 995);

        if (!returnPlane.dataset.bound) {
            returnPlane.dataset.bound = 'true';
            returnPlane.addEventListener('raycaster-intersected', () => {
                Lab.vrGazeTarget = returnBtn;
                setReticleHighlight(true);
                updateVRButtonsCanvas(true);
            });
            returnPlane.addEventListener('raycaster-intersected-cleared', () => {
                if (Lab.vrGazeTarget === returnBtn) {
                    Lab.vrGazeTarget = null;
                    setReticleHighlight(false);
                    updateVRButtonsCanvas(true);
                }
            });
            const drop = (ev) => {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                if (Lab.held) window.dropHeld();
            };
            returnPlane.addEventListener('mousedown', drop);
            returnPlane.addEventListener('click', drop);
        }

        // 5. Barra inferior com legenda clara dos botões físicos
        let vrControlBar = document.getElementById('vr-bottom-controls-bar');
        if (!vrControlBar) {
            vrControlBar = document.createElement('a-plane');
            vrControlBar.setAttribute('id', 'vr-bottom-controls-bar');
            lazyAnchor.appendChild(vrControlBar);
        } else if (vrControlBar.parentElement !== lazyAnchor) {
            lazyAnchor.appendChild(vrControlBar);
        }
        vrControlBar.setAttribute('width', '2.10');
        vrControlBar.setAttribute('height', '0.125');
        vrControlBar.setAttribute('position', '0 -0.71 -1.58');
        vrControlBar.setAttribute('rotation', '-14 0 0');
        ensureBackplateOnEntity(vrControlBar, 2.10, 0.125, 0.062, 0x020617, 0x38bdf8, 994);
    }

    function setReticleHighlight(active) {
        const dot = document.getElementById('vr-reticle-dot');
        const ring = document.getElementById('vr-reticle-ring');
        if (active) {
            if (dot) dot.setAttribute('material', 'color', '#38bdf8');
            if (ring) {
                ring.setAttribute('material', 'color', '#38bdf8');
                ring.setAttribute('scale', '1.45 1.45 1.45');
            }
        } else {
            if (dot) dot.setAttribute('material', 'color', '#ffffff');
            if (ring) {
                ring.setAttribute('material', 'color', '#ffffff');
                ring.setAttribute('scale', '1 1 1');
            }
        }
    }

    AFRAME.registerComponent('vr-lazy-hud-follow', {
        init() {
            this.cam = null;
            this.camPos = new THREE.Vector3();
            this.camQuat = new THREE.Quaternion();
            this.camEuler = new THREE.Euler(0, 0, 0, 'YXZ');
            this.targetQuat = new THREE.Quaternion();
            this.initialized = false;
        },
        tick(t, dt) {
            if (!Lab.isInVR()) {
                this.initialized = false;
                return;
            }
            if (!this.cam) {
                this.cam = document.getElementById('main-camera');
                if (!this.cam) return;
            }

            this.cam.object3D.updateMatrixWorld(true);
            this.cam.object3D.getWorldPosition(this.camPos);
            this.cam.object3D.getWorldQuaternion(this.camQuat);

            this.el.object3D.position.copy(this.camPos);

            this.camEuler.setFromQuaternion(this.camQuat, 'YXZ');
            this.camEuler.x = 0;
            this.camEuler.z = 0;
            this.targetQuat.setFromEuler(this.camEuler);

            if (!this.initialized) {
                this.el.object3D.quaternion.copy(this.targetQuat);
                this.initialized = true;
                return;
            }

            const angleDiff = this.el.object3D.quaternion.angleTo(this.targetQuat);
            if (angleDiff > 0.35) {
                const deltaSec = Math.min((dt || 16) / 1000, 0.05);
                this.el.object3D.quaternion.slerp(this.targetQuat, Math.min(1, deltaSec * 2.4));
            }
        }
    });

    function updateVRWelcomeModalCanvas() {
        const plane = document.getElementById('vr-welcome-canvas-plane');
        if (!plane) return;

        if (!Lab.welcomeCanvas) {
            Lab.welcomeCanvas = document.createElement('canvas');
            Lab.welcomeCanvas.width = 1600;
            Lab.welcomeCanvas.height = 1280;
            Lab.welcomeTexture = new THREE.CanvasTexture(Lab.welcomeCanvas);
        }

        const c = Lab.welcomeCanvas;
        const ctx = c.getContext('2d');

        ctx.fillStyle = '#020617';
        ctx.fillRect(0, 0, c.width, c.height);

        drawRoundRect(ctx, 14, 14, c.width - 28, c.height - 28, 36);
        ctx.fillStyle = '#030816';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 8;
        ctx.stroke();

        drawRoundRect(ctx, 64, 56, 620, 62, 31);
        ctx.fillStyle = '#0c2d48';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 26px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('FÔLEGO FINAL · EXPERIÊNCIA INTERATIVA', 64 + 310, 87);

        const isSpeakingIntro = Boolean(VoiceNarrator && VoiceNarrator.isSpeaking && VoiceNarrator.activeId === 'intro');
        const audioLabel = isSpeakingIntro ? '⏹ Parar Áudio  [Botão X]' : '🔊 Ouvir Áudio  [Botão X]';
        drawRoundRect(ctx, c.width - 520, 56, 456, 62, 31);
        ctx.fillStyle = isSpeakingIntro ? '#991b1b' : '#0f766e';
        ctx.fill();
        ctx.strokeStyle = isSpeakingIntro ? '#fca5a5' : '#5eead4';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 28px Inter, sans-serif';
        ctx.fillText(audioLabel, c.width - 520 + 228, 87);

        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 58px Inter, sans-serif';
        drawWrappedText(ctx, 'Por trás do vapor doce, o que realmente chega ao seu pulmão?', 64, 192, c.width - 128, 70);

        ctx.fillStyle = '#f8fafc';
        ctx.font = '500 34px Inter, sans-serif';
        drawWrappedText(
            ctx,
            'Olhe com a mira central para os itens na bancada. Aperte o Gatilho Lateral (Grip) para pegar ou devolver e segure o Gatilho de Cima para testar.',
            64,
            345,
            c.width - 128,
            46
        );

        const steps = [
            {
                title: '1. Compare os dois pulmões',
                desc: 'Olhe para o pulmão saudável e o danificado na mesa, aperte Grip para pegar e segure o Gatilho de Cima para inflar.',
                color: '#34d399',
                y: 485
            },
            {
                title: '2. Analise o Vape Pod',
                desc: 'Pegue o pod e segure o Gatilho de Cima para ver o vapor carregado de nicotina e metais pesados.',
                color: '#38bdf8',
                y: 668
            },
            {
                title: '3. Controles do Meta Quest 3',
                desc: 'Joystick Esq: Andar | Joystick Dir: Girar 360° | Grip: Pegar/Devolver | Gatilho Cima: Inflar/Vapor | Botão X: Áudio.',
                color: '#fbbf24',
                y: 851
            }
        ];

        steps.forEach((step) => {
            drawRoundRect(ctx, 64, step.y, c.width - 128, 160, 22);
            ctx.fillStyle = '#091326';
            ctx.fill();

            ctx.fillStyle = step.color;
            ctx.fillRect(64, step.y + 16, 14, 128);

            ctx.fillStyle = step.color;
            ctx.font = 'bold 34px Inter, sans-serif';
            ctx.fillText(step.title, 108, step.y + 56);

            ctx.fillStyle = '#ffffff';
            ctx.font = '500 30px Inter, sans-serif';
            drawWrappedText(ctx, step.desc, 108, step.y + 104, c.width - 200, 40);
        });

        const btnX = 64;
        const btnY = 1055;
        const btnW = c.width - 128;
        const btnH = 140;

        drawRoundRect(ctx, btnX, btnY, btnW, btnH, 34);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 46px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Começar o Jogo   [ Aperte Botão A ou Gatilho ]', btnX + btnW / 2, btnY + btnH / 2 + 2);

        applyCanvasToPlane(plane, Lab.welcomeTexture, 997, true, true);
    }

    function updateVRTopStatusBarCanvas(statusText) {
        const topPlane = document.getElementById('vr-top-status-bar');
        if (!topPlane) return;

        if (!Lab.topBarCanvas) {
            Lab.topBarCanvas = document.createElement('canvas');
            Lab.topBarCanvas.width = 2048;
            Lab.topBarCanvas.height = 136;
            Lab.topBarTexture = new THREE.CanvasTexture(Lab.topBarCanvas);
        }

        const c = Lab.topBarCanvas;
        const ctx = c.getContext('2d');

        ctx.clearRect(0, 0, c.width, c.height);

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 38px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('UNIDADE DE PNEUMOLOGIA · DIAGNÓSTICO RESPIRATÓRIO', 52, c.height / 2 + 1);

        const pillLabel = statusText || 'LAB NOMINAL';
        ctx.font = '800 32px JetBrains Mono, monospace';
        const pillW = ctx.measureText(pillLabel).width + 72;
        const pillX = c.width - pillW - 38;
        const pillY = 22;
        const pillH = c.height - 44;

        drawRoundRect(ctx, pillX, pillY, pillW, pillH, 42);
        ctx.fillStyle = '#064e3b';
        ctx.fill();
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3.5;
        ctx.stroke();

        ctx.fillStyle = '#6ee7b7';
        ctx.textAlign = 'center';
        ctx.fillText(pillLabel, pillX + pillW / 2, c.height / 2 + 1);

        applyCanvasToPlane(topPlane, Lab.topBarTexture, 997, true, false);
    }

    function updateVRBottomControlsBarCanvas() {
        const barPlane = document.getElementById('vr-bottom-controls-bar');
        if (!barPlane) return;

        if (!Lab.bottomBarCanvas) {
            Lab.bottomBarCanvas = document.createElement('canvas');
            Lab.bottomBarCanvas.width = 2200;
            Lab.bottomBarCanvas.height = 124;
            Lab.bottomBarTexture = new THREE.CanvasTexture(Lab.bottomBarCanvas);
        }

        const c = Lab.bottomBarCanvas;
        const ctx = c.getContext('2d');

        ctx.clearRect(0, 0, c.width, c.height);

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 32px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
            '[Grip] Pegar / Devolver   ·   [Gatilho Cima] Encher / Vapor   ·   [Botão X] Ouvir Áudio   ·   [Botão A] Entendi   ·   [Botão B] Fechar',
            c.width / 2,
            c.height / 2 + 1
        );

        applyCanvasToPlane(barPlane, Lab.bottomBarTexture, 997, true, false);
    }

    function generateMedicalScreens() {
        const lungPlane = document.getElementById('tv-screen-lungs');
        if (lungPlane) {
            const c1 = document.createElement('canvas');
            c1.width = 1024;
            c1.height = 580;
            const ctx = c1.getContext('2d');

            ctx.fillStyle = '#020617';
            ctx.fillRect(0, 0, 1024, 580);

            ctx.fillStyle = '#040d1a';
            ctx.fillRect(0, 0, 1024, 96);
            ctx.fillStyle = '#38bdf8';
            ctx.font = 'bold 24px Inter, sans-serif';
            ctx.fillText('ANATOMIA PULMONAR · FISIOLOGIA RESPIRATÓRIA', 38, 44);
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '16px Inter, sans-serif';
            ctx.fillText('COMPARATIVO DE EXPANSÃO ALVEOLAR E TROCA GASOSA (O₂ / CO₂)', 38, 72);

            const tv1Speaking = VoiceNarrator && VoiceNarrator.isSpeaking && VoiceNarrator.activeId === 'tv-lungs';
            drawRoundRect(ctx, 738, 24, 250, 42, 21);
            ctx.fillStyle = tv1Speaking ? '#991b1b' : '#0f766e';
            ctx.fill();
            ctx.strokeStyle = tv1Speaking ? '#fca5a5' : '#5eead4';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 15px Inter, sans-serif';
            ctx.fillText(tv1Speaking ? '⏹ PARAR ÁUDIO (CLIQUE)' : '🔊 OUVIR PAINEL (CLIQUE)', 760, 50);

            drawRoundRect(ctx, 36, 118, 430, 426, 16);
            ctx.fillStyle = '#091526';
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 15;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(251, 148);
            ctx.lineTo(251, 238);
            ctx.stroke();

            ctx.strokeStyle = '#0284c7';
            ctx.lineWidth = 3;
            for (let ty = 158; ty <= 225; ty += 13) {
                ctx.beginPath();
                ctx.moveTo(241, ty);
                ctx.lineTo(261, ty);
                ctx.stroke();
            }

            const gradHealthy = ctx.createLinearGradient(110, 190, 245, 430);
            gradHealthy.addColorStop(0, '#38bdf8');
            gradHealthy.addColorStop(1, '#0369a1');
            ctx.fillStyle = gradHealthy;
            ctx.beginPath();
            ctx.moveTo(236, 212);
            ctx.bezierCurveTo(160, 198, 102, 285, 102, 390);
            ctx.bezierCurveTo(102, 438, 170, 448, 232, 418);
            ctx.bezierCurveTo(242, 350, 242, 275, 236, 212);
            ctx.fill();

            ctx.beginPath();
            ctx.moveTo(266, 212);
            ctx.bezierCurveTo(342, 198, 400, 285, 400, 390);
            ctx.bezierCurveTo(400, 438, 332, 448, 270, 418);
            ctx.bezierCurveTo(260, 350, 260, 275, 266, 212);
            ctx.fill();

            ctx.strokeStyle = '#e0f2fe';
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(251, 238); ctx.lineTo(188, 295); ctx.lineTo(150, 342);
            ctx.moveTo(188, 295); ctx.lineTo(198, 362);
            ctx.moveTo(251, 238); ctx.lineTo(314, 295); ctx.lineTo(352, 342);
            ctx.moveTo(314, 295); ctx.lineTo(304, 362);
            ctx.stroke();

            ctx.fillStyle = '#bae6fd';
            [[150, 342], [198, 362], [165, 392], [352, 342], [304, 362], [338, 392]].forEach(([ax, ay]) => {
                ctx.beginPath();
                ctx.arc(ax, ay, 7.5, 0, Math.PI * 2);
                ctx.fill();
            });

            ctx.fillStyle = '#38bdf8';
            ctx.font = 'bold 16px Inter, sans-serif';
            ctx.fillText('CAPACIDADE VITAL: 100%', 148, 488);
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '14px Inter, sans-serif';
            ctx.fillText('Elasticidade Alveolar Preservada', 142, 514);

            drawRoundRect(ctx, 490, 118, 498, 196, 16);
            ctx.fillStyle = '#091526';
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 16px Inter, sans-serif';
            ctx.fillText('ESPIROMETRIA  ·  SpO₂ 99%  ·  FR 16 IRPM', 516, 152);

            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(516, 235);
            ctx.lineTo(960, 235);
            ctx.stroke();

            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 4;
            ctx.beginPath();
            for (let gx = 0; gx <= 440; gx += 5) {
                const gy = 235 - Math.sin((gx / 440) * Math.PI * 2.5) * 46;
                if (gx === 0) ctx.moveTo(516 + gx, gy);
                else ctx.lineTo(516 + gx, gy);
            }
            ctx.stroke();

            drawRoundRect(ctx, 490, 332, 498, 212, 16);
            ctx.fillStyle = '#091526';
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#34d399';
            ctx.font = 'bold 17px Inter, sans-serif';
            drawWrappedText(ctx, '● PULMÃO SAUDÁVEL: SpO₂ 99% · Alvéolos Íntegros', 516, 368, 446, 22);

            ctx.fillStyle = '#fb923c';
            drawWrappedText(ctx, '● PULMÃO DANIFICADO: Inflamação e Perda Elástica', 516, 412, 446, 22);

            ctx.fillStyle = '#f1f5f9';
            ctx.font = '15px Inter, sans-serif';
            drawWrappedText(
                ctx,
                'Meta Quest 3: olhe com a mira central para o pulmão ou pod e aperte o Gatilho Lateral (Grip) para pegar. Segure o Gatilho de Cima para inflar ou soltar vapor.',
                516,
                462,
                446,
                22
            );

            const tex1 = new THREE.CanvasTexture(c1);
            applyCanvasToPlane(lungPlane, tex1, 10, false, true);

            if (!lungPlane.dataset.audioBound) {
                lungPlane.dataset.audioBound = 'true';
                lungPlane.classList.add('interactable', 'gaze-target');
                const tv1Text = 'Anatomia Pulmonar e Fisiologia Respiratória. Comparativo de expansão alveolar e troca gasosa. No pulmão saudável, a capacidade vital é de cem por cento, com saturação de oxigênio em noventa e nove por cento, alvéolos íntegros e elasticidade preservada. Já no pulmão danificado, há inflamação e perda de elasticidade, dificultando a entrada de ar.';
                const triggerTv1 = (ev) => {
                    if (ev && ev.stopPropagation) ev.stopPropagation();
                    VoiceNarrator.unlock();
                    VoiceNarrator.toggle(tv1Text, 'tv-lungs');
                };
                lungPlane.addEventListener('mousedown', triggerTv1);
                lungPlane.addEventListener('click', triggerTv1);
            }
        }

        const bodyPlane = document.getElementById('tv-screen-body');
        if (bodyPlane) {
            const c2 = document.createElement('canvas');
            c2.width = 1024;
            c2.height = 580;
            const ctx = c2.getContext('2d');

            ctx.fillStyle = '#020617';
            ctx.fillRect(0, 0, 1024, 580);

            ctx.fillStyle = '#040d1a';
            ctx.fillRect(0, 0, 1024, 96);
            ctx.fillStyle = '#38bdf8';
            ctx.font = 'bold 24px Inter, sans-serif';
            ctx.fillText('CORPO HUMANO · SISTEMA CARDIORRESPIRATÓRIO', 38, 44);
            ctx.fillStyle = '#cbd5e1';
            ctx.font = '16px Inter, sans-serif';
            ctx.fillText('IMPACTO SISTÊMICO DA INALAÇÃO DE AEROSSÓIS E NICOTINA', 38, 72);

            const tv2Speaking = VoiceNarrator && VoiceNarrator.isSpeaking && VoiceNarrator.activeId === 'tv-body';
            drawRoundRect(ctx, 738, 24, 250, 42, 21);
            ctx.fillStyle = tv2Speaking ? '#991b1b' : '#0f766e';
            ctx.fill();
            ctx.strokeStyle = tv2Speaking ? '#fca5a5' : '#5eead4';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 15px Inter, sans-serif';
            ctx.fillText(tv2Speaking ? '⏹ PARAR ÁUDIO (CLIQUE)' : '🔊 OUVIR PAINEL (CLIQUE)', 760, 50);

            drawRoundRect(ctx, 36, 118, 350, 426, 16);
            ctx.fillStyle = '#091526';
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2;
            ctx.stroke();

            ctx.fillStyle = '#0c2d48';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.5;

            ctx.beginPath();
            ctx.arc(211, 175, 32, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(195, 208);
            ctx.lineTo(138, 230);
            ctx.lineTo(125, 372);
            ctx.lineTo(154, 376);
            ctx.lineTo(164, 272);
            ctx.lineTo(164, 495);
            ctx.lineTo(258, 495);
            ctx.lineTo(258, 272);
            ctx.lineTo(268, 376);
            ctx.lineTo(297, 372);
            ctx.lineTo(284, 230);
            ctx.lineTo(227, 208);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.strokeStyle = '#7dd3fc';
            ctx.lineWidth = 4.5;
            ctx.beginPath();
            ctx.moveTo(211, 182);
            ctx.lineTo(211, 256);
            ctx.stroke();

            ctx.fillStyle = '#0ea5e9';
            ctx.beginPath();
            ctx.ellipse(190, 290, 20, 38, -0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(232, 290, 20, 38, 0.1, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#f43f5e';
            ctx.beginPath();
            ctx.arc(216, 302, 12, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(216, 314);
            ctx.lineTo(216, 420);
            ctx.moveTo(216, 350);
            ctx.lineTo(182, 388);
            ctx.lineTo(216, 350);
            ctx.lineTo(250, 388);
            ctx.stroke();

            ctx.fillStyle = '#cbd5e1';
            ctx.font = '14px Inter, sans-serif';
            ctx.fillText('Troca Gasosa & Circulação Sistêmica', 96, 524);

            const cards = [
                {
                    title: '1. OXIGENAÇÃO SANGUÍNEA (O₂)',
                    desc: 'Alvéolos saudáveis transferem oxigênio puro para a corrente sanguínea e irrigam o cérebro.',
                    color: '#34d399',
                    y: 118
                },
                {
                    title: '2. SISTEMA CARDIOVASCULAR',
                    desc: 'A nicotina acelera a frequência cardíaca e provoca vasoconstrição arterial.',
                    color: '#fb7185',
                    y: 268
                },
                {
                    title: '3. METAIS PESADOS E DIACETIL',
                    desc: 'Partículas ultrafinas atingem os bronquíolos terminais causando fibrose e inflamação.',
                    color: '#fb923c',
                    y: 418
                }
            ];

            cards.forEach((card) => {
                drawRoundRect(ctx, 410, card.y, 578, 126, 14);
                ctx.fillStyle = '#091526';
                ctx.fill();
                ctx.strokeStyle = card.color;
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.fillStyle = card.color;
                ctx.fillRect(410, card.y + 18, 6, 90);

                ctx.fillStyle = card.color;
                ctx.font = 'bold 18px Inter, sans-serif';
                ctx.fillText(card.title, 434, card.y + 38);

                ctx.fillStyle = '#ffffff';
                ctx.font = '16px Inter, sans-serif';
                drawWrappedText(ctx, card.desc, 434, card.y + 70, 530, 23);
            });

            const tex2 = new THREE.CanvasTexture(c2);
            applyCanvasToPlane(bodyPlane, tex2, 10, false, true);

            if (!bodyPlane.dataset.audioBound) {
                bodyPlane.dataset.audioBound = 'true';
                bodyPlane.classList.add('interactable', 'gaze-target');
                const tv2Text = 'Corpo Humano e Sistema Cardiorrespiratório. Impacto sistêmico da inalação de aerossóis e nicotina. Um: Oxigenação sanguínea. Alvéolos saudáveis transferem oxigênio puro para a corrente sanguínea e irrigam o cérebro. Dois: Sistema cardiovascular. A nicotina acelera a frequência cardíaca e provoca vasoconstrição arterial. Três: Metais pesados e diacetil. Partículas ultrafinas atingem os bronquíolos terminais causando fibrose e inflamação.';
                const triggerTv2 = (ev) => {
                    if (ev && ev.stopPropagation) ev.stopPropagation();
                    VoiceNarrator.unlock();
                    VoiceNarrator.toggle(tv2Text, 'tv-body');
                };
                bodyPlane.addEventListener('mousedown', triggerTv2);
                bodyPlane.addEventListener('click', triggerTv2);
            }
        }
    }

    function updateVRPillHudCanvas() {
        ensureVRHudEntities();
        const plane = document.getElementById('vr-pill-canvas-plane');
        if (!plane) return;

        if (!Lab.pillCanvas) {
            Lab.pillCanvas = document.createElement('canvas');
            Lab.pillCanvas.width = 1600;
            Lab.pillCanvas.height = 510;
            Lab.pillTexture = new THREE.CanvasTexture(Lab.pillCanvas);
        }

        const c = Lab.pillCanvas;
        const ctx = c.getContext('2d');

        ctx.clearRect(0, 0, c.width, c.height);

        const avatarCX = 82;
        const avatarCY = 415;
        ctx.beginPath();
        ctx.arc(avatarCX, avatarCY, 60, 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#38bdf8';
        ctx.stroke();

        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(avatarCX, avatarCY - 22);
        ctx.lineTo(avatarCX, avatarCY - 40);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(avatarCX, avatarCY - 42, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = '#34d399';
        ctx.fill();

        drawRoundRect(ctx, avatarCX - 30, avatarCY - 24, 60, 40, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        drawRoundRect(ctx, avatarCX - 22, avatarCY - 15, 44, 24, 10);
        ctx.fillStyle = '#0f172a';
        ctx.fill();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(avatarCX - 10, avatarCY - 4, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(avatarCX + 10, avatarCY - 4, 4.5, 0, Math.PI * 2); ctx.fill();

        const boxX = 164;
        const boxY = 10;
        const boxW = c.width - boxX - 10;
        const boxH = c.height - 20;

        drawRoundRect(ctx, boxX, boxY, boxW, boxH, 28);
        ctx.fillStyle = '#020617';
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 30px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText('P r o f .   S i l v a   —   P n e u m o l o g i s t a   C h e f e', boxX + 38, boxY + 52);

        const guideStr = (RobotTutor && RobotTutor.currentText)
            ? RobotTutor.currentText
            : 'Olhe com a mira central para um dos pulmões ou o vape pod na mesa e aperte o Gatilho Lateral (Grip) para pegar.';

        const isLongText = guideStr.length > 155;
        ctx.font = isLongText ? '600 34px Inter, sans-serif' : '600 39px Inter, sans-serif';
        ctx.fillStyle = '#ffffff';
        drawWrappedText(ctx, guideStr, boxX + 38, boxY + 108, boxW - 76, isLongText ? 44 : 50);

        const actions = (RobotTutor && RobotTutor.currentActions && RobotTutor.currentActions.length > 0)
            ? RobotTutor.currentActions
            : [{ label: 'Como usar [A]', action: 'protocol', primary: true }, { label: 'Fechar [B]', action: 'dismiss' }];

        let btnX = boxX + 38;
        const btnY = boxY + boxH - 86;
        const btnH = 68;

        actions.forEach((act) => {
            const isPrimary = Boolean(act.primary);
            const btnHint = act.label.includes('[') ? act.label : `${act.label} [${isPrimary ? 'A' : 'B'}]`;
            ctx.font = 'bold 29px Inter, sans-serif';
            const btnW = ctx.measureText(btnHint).width + 58;

            drawRoundRect(ctx, btnX, btnY, btnW, btnH, 34);
            if (isPrimary) {
                ctx.fillStyle = '#0ea5e9';
                ctx.fill();
                ctx.strokeStyle = '#7dd3fc';
                ctx.lineWidth = 3;
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
            } else {
                ctx.fillStyle = '#1e293b';
                ctx.fill();
                ctx.strokeStyle = '#94a3b8';
                ctx.lineWidth = 3;
                ctx.stroke();
                ctx.fillStyle = '#f8fafc';
            }

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(btnHint, btnX + btnW / 2, btnY + btnH / 2 + 1);
            ctx.textAlign = 'left';
            ctx.textBaseline = 'alphabetic';

            btnX += btnW + 20;
        });

        const isSpeakingTutor = Boolean(VoiceNarrator && VoiceNarrator.isSpeaking && VoiceNarrator.activeId === 'tutor');
        const audioBtnLabel = isSpeakingTutor ? '⏹ Parar [Botão X]' : '🔊 Ouvir [Botão X]';
        ctx.font = 'bold 29px Inter, sans-serif';
        const audioBtnW = ctx.measureText(audioBtnLabel).width + 58;
        const audioBtnX = btnX;

        drawRoundRect(ctx, audioBtnX, btnY, audioBtnW, btnH, 34);
        ctx.fillStyle = isSpeakingTutor ? '#991b1b' : '#0f766e';
        ctx.fill();
        ctx.strokeStyle = isSpeakingTutor ? '#fca5a5' : '#5eead4';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(audioBtnLabel, audioBtnX + audioBtnW / 2, btnY + btnH / 2 + 1);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        applyCanvasToPlane(plane, Lab.pillTexture, 996, true, false);
    }

    function updateVRButtonsCanvas(forceRedraw = false) {
        ensureVRHudEntities();
        const actionPlane = document.getElementById('vr-btn-action-plane');
        const returnPlane = document.getElementById('vr-btn-return-plane');

        const isPressed = Lab.vrButtonActionPressed || Lab.vrTopTriggerPressed || Lab.pcActionPressed;
        const isHoveredAction = Lab.vrGazeTarget && Lab.vrGazeTarget.id === 'vr-btn-action';
        const isHoveredReturn = Lab.vrGazeTarget && Lab.vrGazeTarget.id === 'vr-btn-return';
        const stateKey = `${Lab.held}|${isPressed}|${isHoveredAction}|${isHoveredReturn}`;

        if (!forceRedraw && Lab.lastBtnStateKey === stateKey) return;
        Lab.lastBtnStateKey = stateKey;

        if (actionPlane) {
            if (!Lab.actionBtnCanvas) {
                Lab.actionBtnCanvas = document.createElement('canvas');
                Lab.actionBtnCanvas.width = 820;
                Lab.actionBtnCanvas.height = 148;
                Lab.actionBtnTexture = new THREE.CanvasTexture(Lab.actionBtnCanvas);
            }
            const c = Lab.actionBtnCanvas;
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, c.width, c.height);

            if (actionPlane.object3D) {
                actionPlane.object3D.traverse((node) => {
                    if (node.isMesh && node.userData.isInnerFill) {
                        node.material.color.setHex(isPressed ? 0x0369a1 : (isHoveredAction ? 0x0284c7 : 0x0ea5e9));
                    }
                });
            }

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 34px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const label = Lab.held === 'vape'
                ? '💨 [Gatilho Cima] Soltar Fumaça'
                : '🫁 [Gatilho Cima] Encher Pulmão';
            ctx.fillText(label, c.width / 2, c.height / 2 + 2);

            applyCanvasToPlane(actionPlane, Lab.actionBtnTexture, 997, true, false);
        }

        if (returnPlane) {
            if (!Lab.returnBtnCanvas) {
                Lab.returnBtnCanvas = document.createElement('canvas');
                Lab.returnBtnCanvas.width = 820;
                Lab.returnBtnCanvas.height = 148;
                Lab.returnBtnTexture = new THREE.CanvasTexture(Lab.returnBtnCanvas);
            }
            const c = Lab.returnBtnCanvas;
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, c.width, c.height);

            if (returnPlane.object3D) {
                returnPlane.object3D.traverse((node) => {
                    if (node.isMesh && node.userData.isInnerFill) {
                        node.material.color.setHex(isHoveredReturn ? 0x0369a1 : 0x0284c7);
                    }
                });
            }

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 34px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('[Grip ou Botão Y] Devolver Amostra', c.width / 2, c.height / 2 + 2);

            applyCanvasToPlane(returnPlane, Lab.returnBtnTexture, 997, true, false);
        }
    }

    const Lab = {
        held: null,
        heldEl: null,
        scanComplete: false,
        scanning: false,
        vapeWasGrabbed: false,
        audioCtx: null,
        pcActionPressed: false,
        vrTopTriggerPressed: false,
        vrButtonActionPressed: false,
        vrGazeTarget: null,
        lastBtnStateKey: '',
        introDismissed: false,
        gameStarted: false,
        vrIntroSeen: false,
        vrTutorialDismissed: false,
        lastVRState: null,
        vrCameraElevated: false,
        baseRigY: null,
        baseCamY: null,
        welcomeCanvas: null,
        welcomeTexture: null,
        topBarCanvas: null,
        topBarTexture: null,
        pillCanvas: null,
        pillTexture: null,
        actionBtnCanvas: null,
        actionBtnTexture: null,
        returnBtnCanvas: null,
        returnBtnTexture: null,
        bottomBarCanvas: null,
        bottomBarTexture: null,
        rotateKeys: { up: false, down: false, left: false, right: false },
        isRotatingWithMouse: false,
        lastMouseX: 0,
        lastMouseY: 0,

        isInVR() {
            const scene = document.querySelector('a-scene');
            if (!scene) return false;
            return Boolean(
                scene.is('vr-mode') ||
                scene.xrSession ||
                (scene.renderer && scene.renderer.xr && scene.renderer.xr.isPresenting)
            );
        },

        applyVRCameraHeight(inVR) {
            const cam = document.getElementById('main-camera');
            if (!cam) return;
            const rig = cam.parentElement && cam.parentElement.tagName && cam.parentElement.tagName.toLowerCase() !== 'a-scene'
                ? cam.parentElement
                : null;

            if (inVR && !this.vrCameraElevated) {
                if (rig && rig.object3D) {
                    this.baseRigY = rig.object3D.position.y;
                    rig.object3D.position.y = this.baseRigY + 0.35;
                } else if (cam.object3D) {
                    this.baseCamY = cam.object3D.position.y;
                    cam.object3D.position.y = this.baseCamY + 0.65;
                }
                this.vrCameraElevated = true;
            } else if (!inVR && this.vrCameraElevated) {
                if (rig && rig.object3D && this.baseRigY !== null) {
                    rig.object3D.position.y = this.baseRigY;
                } else if (cam.object3D && this.baseCamY !== null) {
                    cam.object3D.position.y = this.baseCamY;
                }
                this.vrCameraElevated = false;
            }
        },

        setEntityVisible(el, visible) {
            if (!el) return;
            const flag = Boolean(visible);
            el.setAttribute('visible', flag);
            if (el.object3D) {
                el.object3D.visible = flag;
                el.object3D.traverse((node) => {
                    node.visible = flag;
                });
            }
        },

        resetSimulationForVR() {
            VoiceNarrator.stop();

            ['pulmao-model', 'pulmao-danificado', 'vape-pod'].forEach((id) => {
                const el = document.getElementById(id);
                const g = el && el.components['lab-grabbable'];
                if (g) g.resetToOriginal();
            });

            this.held = null;
            this.heldEl = null;
            this.scanComplete = false;
            this.scanning = false;
            this.vapeWasGrabbed = false;
            this.pcActionPressed = false;
            this.vrTopTriggerPressed = false;
            this.vrButtonActionPressed = false;
            this.vrGazeTarget = null;
            this.gameStarted = false;
            this.vrIntroSeen = false;
            this.vrTutorialDismissed = false;

            const ring = document.getElementById('ring-center');
            if (ring) {
                ring.setAttribute('material', 'color: #67e8f9; emissive: #22d3ee; emissiveIntensity: 0.5');
            }

            const rig = document.getElementById('rig');
            if (rig && rig.object3D) {
                rig.object3D.position.x = 0;
                rig.object3D.position.z = 0.25;
                rig.object3D.rotation.set(0, 0, 0);
            }
        },

        initAudio() {
            if (!this.audioCtx) {
                try {
                    this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                } catch (e) {}
            }
            if (this.audioCtx && this.audioCtx.state === 'suspended') {
                this.audioCtx.resume().catch(() => {});
            }
            return this.audioCtx;
        },

        playTone(type) {
            const ctx = this.initAudio();
            if (!ctx || ctx.state !== 'running') return;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);

            const now = ctx.currentTime;
            if (type === 'grab') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(620, now);
                osc.frequency.linearRampToValueAtTime(880, now + 0.08);
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
                osc.start(now); osc.stop(now + 0.14);
            } else if (type === 'metal') {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(240, now);
                osc.frequency.exponentialRampToValueAtTime(80, now + 0.22);
                gain.gain.setValueAtTime(0.07, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
                osc.start(now); osc.stop(now + 0.24);
            } else if (type === 'scan') {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(420, now);
                osc.frequency.linearRampToValueAtTime(980, now + 0.5);
                gain.gain.setValueAtTime(0.03, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
                osc.start(now); osc.stop(now + 0.55);
            } else if (type === 'vape') {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(160, now);
                osc.frequency.linearRampToValueAtTime(110, now + 0.12);
                gain.gain.setValueAtTime(0.025, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
                osc.start(now); osc.stop(now + 0.14);
            }
        },

        haptic(intensity = 0.45, ms = 40) {
            const scene = document.querySelector('a-scene');
            const session = scene && (scene.xrSession || (scene.renderer && scene.renderer.xr && scene.renderer.xr.getSession && scene.renderer.xr.getSession()));
            if (!session || !session.inputSources) return;
            session.inputSources.forEach((src) => {
                const pad = src.gamepad;
                if (pad && pad.hapticActuators && pad.hapticActuators[0]) {
                    pad.hapticActuators[0].pulse(intensity, ms);
                }
            });
        },

        configureComfortCamera() {
            const cam = document.getElementById('main-camera');
            if (!cam) return;
            cam.setAttribute('wasd-controls', {
                enabled: !this.held,
                acceleration: 16,
                easing: 12
            });
            const lookComp = cam.components && cam.components['look-controls'];
            if (lookComp) {
                lookComp.data.touchEnabled = true;
                lookComp.data.mouseEnabled = true;
            }
        },

        setPlayerWalkEnabled(enabled) {
            const cam = document.getElementById('main-camera');
            if (cam) {
                cam.setAttribute('wasd-controls', {
                    enabled: Boolean(enabled),
                    acceleration: 16,
                    easing: 12
                });
            }
        },

        applyUIRenderOrder() {
            const orderMap = [
                { id: 'vr-welcome-canvas-plane', order: 997, solid: true },
                { id: 'vr-top-status-bar', order: 997, solid: false },
                { id: 'vr-pill-canvas-plane', order: 996, solid: false },
                { id: 'vr-bottom-controls-bar', order: 997, solid: false },
                { id: 'vr-btn-action-plane', order: 997, solid: false },
                { id: 'vr-btn-return-plane', order: 997, solid: false },
                { id: 'vr-reticle-ring', order: 998, solid: true },
                { id: 'vr-reticle-dot', order: 999, solid: true }
            ];
            orderMap.forEach(({ id, order, solid }) => {
                const el = document.getElementById(id);
                if (el && el.object3D) {
                    el.object3D.traverse((node) => {
                        if (node.isMesh && !node.userData.isBackplateMesh) {
                            node.renderOrder = order;
                            node.frustumCulled = false;
                            if (node.material) {
                                node.material.depthTest = false;
                                node.material.depthWrite = false;
                                if (solid) {
                                    node.material.transparent = false;
                                }
                                node.material.opacity = 1.0;
                            }
                        }
                    });
                }
            });
        },

        resolveGrabbableTarget(candidateEl) {
            const target = resolveInteractableRoot(candidateEl || this.vrGazeTarget);
            if (target && target.hasAttribute && target.hasAttribute('lab-grabbable')) {
                return target;
            }

            const items = ['pulmao-model', 'pulmao-danificado', 'vape-pod']
                .map((id) => document.getElementById(id))
                .filter(Boolean);

            const cam = document.getElementById('main-camera');
            if (!cam || !cam.object3D) return null;

            const camPos = new THREE.Vector3();
            const camDir = new THREE.Vector3();
            const itemPos = new THREE.Vector3();
            const toItem = new THREE.Vector3();

            cam.object3D.updateMatrixWorld(true);
            cam.object3D.getWorldPosition(camPos);
            cam.object3D.getWorldDirection(camDir);

            let bestEl = null;
            let bestAngle = 0.42;

            items.forEach((el) => {
                el.object3D.updateMatrixWorld(true);
                el.object3D.getWorldPosition(itemPos);
                toItem.subVectors(itemPos, camPos);
                const distCam = toItem.length();
                if (distCam > 0.1 && distCam < 5.0) {
                    toItem.normalize();
                    const angle = camDir.angleTo(toItem);
                    if (angle < bestAngle) {
                        bestAngle = angle;
                        bestEl = el;
                    }
                }
            });

            return bestEl;
        },

        tryGrabFromCenterReticle() {
            if (!this.gameStarted) return false;
            if (this.heldEl) return false;
            const target = this.resolveGrabbableTarget(this.vrGazeTarget);
            if (!target || !target.hasAttribute('lab-grabbable')) {
                this.playTone('metal');
                return false;
            }
            const comp = target.components['lab-grabbable'];
            if (!comp) return false;
            const cam = document.getElementById('main-camera');
            comp.grab(cam);
            return true;
        },

        startVRGame() {
            if (this.gameStarted) return;
            VoiceNarrator.unlock();
            this.gameStarted = true;
            this.introDismissed = true;
            this.vrIntroSeen = true;
            this.vrTutorialDismissed = true;
            this.playTone('grab');
            this.haptic(0.55, 45);
            RobotTutor.say('welcome');
            this.updateHud();
        },

        setVRModeUI(inVR) {
            const flag = Boolean(inVR);
            const changedToVR = flag && this.lastVRState !== true;
            this.lastVRState = flag;

            if (document.body) {
                document.body.classList.toggle('is-vr-presenting', flag);
            }

            const desktopOverlay = document.getElementById('folego-intro-overlay');
            if (desktopOverlay) {
                desktopOverlay.style.display = (!flag && !this.introDismissed) ? 'flex' : 'none';
            }

            if (changedToVR) {
                this.resetSimulationForVR();
            }

            this.applyVRCameraHeight(flag);
            ensureVRHudEntities();
            generateMedicalScreens();

            const gazeCursor = document.getElementById('vr-gaze-cursor');
            const welcomeModal = document.getElementById('vr-welcome-modal');
            const topBar = document.getElementById('vr-top-status-bar');
            const bottomHudGroup = document.getElementById('vr-bottom-hud-group');
            const vrFloatingActions = document.getElementById('vr-floating-actions');
            const vrControlBar = document.getElementById('vr-bottom-controls-bar');

            this.setEntityVisible(gazeCursor, flag);

            if (flag) {
                if (gazeCursor && gazeCursor.components && gazeCursor.components.raycaster) {
                    gazeCursor.components.raycaster.refreshObjects();
                }

                const showWelcome = !this.gameStarted;
                updateVRWelcomeModalCanvas();
                updateVRTopStatusBarCanvas('LAB NOMINAL');
                updateVRPillHudCanvas();
                updateVRButtonsCanvas(true);
                updateVRBottomControlsBarCanvas();
                this.applyUIRenderOrder();

                this.setEntityVisible(welcomeModal, showWelcome);
                this.setEntityVisible(topBar, !showWelcome);
                this.setEntityVisible(bottomHudGroup, !showWelcome && RobotTutor.isVisible);
                this.setEntityVisible(vrFloatingActions, !showWelcome && Boolean(this.held));
                this.setEntityVisible(vrControlBar, !showWelcome);
            } else {
                this.vrTopTriggerPressed = false;
                this.vrButtonActionPressed = false;
                this.setEntityVisible(welcomeModal, false);
                this.setEntityVisible(topBar, false);
                this.setEntityVisible(bottomHudGroup, false);
                this.setEntityVisible(vrFloatingActions, false);
                this.setEntityVisible(vrControlBar, false);
            }
            this.updateHud();
        },

        dismissIntro() {
            if (this.introDismissed) return;
            VoiceNarrator.unlock();
            this.introDismissed = true;
            this.gameStarted = true;
            const desktopOverlay = document.getElementById('folego-intro-overlay');
            if (desktopOverlay) {
                desktopOverlay.style.display = 'none';
            }
            this.playTone('grab');
            RobotTutor.say('welcome');
        },

        dismissVRTutorial() {
            this.startVRGame();
        },

        updateHud() {
            const status = document.getElementById('system-status');
            const dropButton = document.getElementById('btn-drop');
            const actionButton = document.getElementById('btn-action-item');
            const vrTopBar = document.getElementById('vr-top-status-bar');
            const vrFloatingActions = document.getElementById('vr-floating-actions');
            const vrBottomHudGroup = document.getElementById('vr-bottom-hud-group');
            const vrWelcomeModal = document.getElementById('vr-welcome-modal');
            const vrControlBar = document.getElementById('vr-bottom-controls-bar');
            const gazeCursor = document.getElementById('vr-gaze-cursor');
            const inVR = this.isInVR();

            if (document.body) {
                document.body.classList.toggle('is-vr-presenting', inVR);
            }

            ensureVRHudEntities();

            const itemLabels = {
                pulmao: 'PULMÃO DANIFICADO',
                danificado: 'PULMÃO SAUDÁVEL',
                vape: 'VAPE POD',
            };

            const statusStr = (this.held && itemLabels[this.held])
                ? `${itemLabels[this.held]}`
                : (this.scanComplete ? 'SCAN QUÍMICO OK' : (this.scanning ? 'ANALISANDO POD...' : 'LAB NOMINAL'));

            if (status) status.textContent = statusStr;

            const showVRWelcome = inVR && !this.gameStarted;

            this.setEntityVisible(gazeCursor, inVR);
            this.setEntityVisible(vrWelcomeModal, showVRWelcome);
            this.setEntityVisible(vrTopBar, inVR && !showVRWelcome);
            this.setEntityVisible(vrBottomHudGroup, inVR && !showVRWelcome && RobotTutor.isVisible);
            this.setEntityVisible(vrFloatingActions, inVR && !showVRWelcome && Boolean(this.held));
            this.setEntityVisible(vrControlBar, inVR && !showVRWelcome);

            if (inVR) {
                if (showVRWelcome) {
                    updateVRWelcomeModalCanvas();
                } else {
                    updateVRTopStatusBarCanvas(statusStr);
                    updateVRPillHudCanvas();
                    updateVRButtonsCanvas(true);
                    updateVRBottomControlsBarCanvas();
                }
                this.applyUIRenderOrder();
            }

            if (dropButton) dropButton.classList.toggle('hidden', inVR || !this.held);

            if (actionButton) {
                actionButton.classList.toggle('hidden', inVR || !this.held);
                if (this.held === 'vape') {
                    actionButton.textContent = '💨 Segurar para Soltar Fumaça';
                } else if (this.held === 'pulmao' || this.held === 'danificado') {
                    actionButton.textContent = '🫁 Segurar para Encher Pulmão';
                }
                if (!this.held) actionButton.classList.remove('active-hold');
            }

            this.setPlayerWalkEnabled(!this.held);
        },

        beginScan() {
            if (this.scanComplete || this.scanning || !this.vapeWasGrabbed) return;
            this.scanning = true;
            this.playTone('scan');
            if (!this.held) {
                RobotTutor.say('scan_start');
            }
            const ring = document.getElementById('ring-center');
            if (ring) ring.setAttribute('material', 'color: #fb923c; emissive: #fb923c; emissiveIntensity: 1.6');
            this.updateHud();
            setTimeout(() => this.completeScan(), 2200);
        },

        completeScan() {
            this.scanning = false;
            this.scanComplete = true;
            const ring = document.getElementById('ring-center');
            if (ring) ring.setAttribute('material', 'color: #22d3ee; emissive: #22d3ee; emissiveIntensity: 1.1');
            this.updateHud();
            if (!this.held) {
                RobotTutor.say('scan_done');
            }
        },
    };

    window.Lab = Lab;

    // Motor de Voz Neural em Português (Amazon Polly / StreamElements API + Google TTS + Web Speech Fallback)
    const VoiceNarrator = {
        isSpeaking: false,
        activeId: null,
        audioEl: null,
        unlocked: false,
        queue: [],
        runToken: 0,
        onStateChangeCb: null,

        ensureAudioEl() {
            if (!this.audioEl) {
                this.audioEl = document.createElement('audio');
                this.audioEl.preload = 'auto';
                this.audioEl.setAttribute('playsinline', '');
                this.audioEl.style.display = 'none';
                document.body.appendChild(this.audioEl);
            }
            return this.audioEl;
        },

        unlock() {
            Lab.initAudio();
            const el = this.ensureAudioEl();
            if (!this.unlocked) {
                try {
                    el.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
                    const p = el.play();
                    if (p && p.then) {
                        p.then(() => { el.pause(); }).catch(() => {});
                    }
                } catch (e) {}
                this.unlocked = true;
            }
        },

        splitIntoChunks(text, maxLen = 180) {
            const sentences = text.split(/(?<=[.!?:;])\s+/);
            const chunks = [];
            let current = '';

            sentences.forEach((s) => {
                if ((current + ' ' + s).trim().length <= maxLen) {
                    current = (current + ' ' + s).trim();
                } else {
                    if (current) chunks.push(current);
                    if (s.length <= maxLen) {
                        current = s;
                    } else {
                        const words = s.split(' ');
                        let part = '';
                        words.forEach((w) => {
                            if ((part + ' ' + w).trim().length <= maxLen) {
                                part = (part + ' ' + w).trim();
                            } else {
                                if (part) chunks.push(part);
                                part = w;
                            }
                        });
                        current = part;
                    }
                }
            });
            if (current) chunks.push(current);
            return chunks;
        },

        setSpeakingState(speaking, id = null) {
            this.isSpeaking = speaking;
            this.activeId = speaking ? id : null;
            updateVRWelcomeModalCanvas();
            updateVRPillHudCanvas();
            generateMedicalScreens();
            Lab.applyUIRenderOrder();
            if (this.onStateChangeCb) {
                this.onStateChangeCb(speaking);
            }
        },

        getProviderUrls(chunk) {
            const q = encodeURIComponent(chunk);
            return [
                `https://api.streamelements.com/kappa/v2/speech?voice=Camila&text=${q}`,
                `https://api.streamelements.com/kappa/v2/speech?voice=Ricardo&text=${q}`,
                `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=pt-BR&client=gtx&q=${q}`,
                `https://translate.google.com/translate_tts?ie=UTF-8&tl=pt-BR&client=tw-ob&q=${q}`
            ];
        },

        tryPlayUrlList(urls, index, onSuccess, onAllFailed, token) {
            if (this.runToken !== token) return;
            if (index >= urls.length) {
                onAllFailed();
                return;
            }

            const el = this.ensureAudioEl();
            const url = urls[index];
            let advanced = false;

            const nextProvider = () => {
                if (advanced || this.runToken !== token) return;
                advanced = true;
                clearTimeout(timeoutId);
                this.tryPlayUrlList(urls, index + 1, onSuccess, onAllFailed, token);
            };

            const timeoutId = setTimeout(nextProvider, 4500);

            el.onplaying = () => {
                clearTimeout(timeoutId);
            };
            el.onended = () => {
                clearTimeout(timeoutId);
                if (!advanced && this.runToken === token) {
                    onSuccess();
                }
            };
            el.onerror = nextProvider;

            try {
                el.src = url;
                el.load();
                const playPromise = el.play();
                if (playPromise && playPromise.catch) {
                    playPromise.catch(nextProvider);
                }
            } catch (e) {
                nextProvider();
            }
        },

        speakWebSpeechFallback(remainingText, token) {
            if (!('speechSynthesis' in window)) {
                if (this.runToken === token) this.setSpeakingState(false, null);
                return;
            }
            try {
                window.speechSynthesis.cancel();
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                const u = new SpeechSynthesisUtterance(remainingText);
                u.lang = 'pt-BR';
                u.volume = 1.0;
                u.rate = 1.0;
                const voices = window.speechSynthesis.getVoices() || [];
                const pt = voices.find((v) => v.lang && v.lang.toLowerCase().includes('pt-br'))
                    || voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('pt'));
                if (pt) u.voice = pt;
                u.onend = u.onerror = () => {
                    if (this.runToken === token) this.setSpeakingState(false, null);
                };
                window.speechSynthesis.speak(u);
            } catch (e) {
                if (this.runToken === token) this.setSpeakingState(false, null);
            }
        },

        playNextChunk(id, token) {
            if (this.runToken !== token) return;
            if (this.queue.length === 0) {
                this.setSpeakingState(false, null);
                return;
            }

            const chunk = this.queue.shift();
            const urls = this.getProviderUrls(chunk);
            if (id === 'tutor') {
                const ricardo = urls.splice(1, 1)[0];
                urls.unshift(ricardo);
            }

            this.tryPlayUrlList(
                urls,
                0,
                () => this.playNextChunk(id, token),
                () => {
                    const remaining = [chunk, ...this.queue].join(' ');
                    this.queue = [];
                    this.speakWebSpeechFallback(remaining, token);
                },
                token
            );
        },

        speak(text, id = null, onStateChange = null) {
            this.stop();
            this.onStateChangeCb = onStateChange;

            if (!text) return;

            const cleanText = text
                .replace(/\*\*/g, '')
                .replace(/\[.*?\]/g, '')
                .replace(/[●·]/g, ', ')
                .replace(/O₂/g, 'oxigênio')
                .replace(/CO₂/g, 'gás carbônico')
                .replace(/SpO₂/g, 'saturação de oxigênio')
                .replace(/360°/g, '360 graus')
                .replace(/\s+/g, ' ')
                .trim();

            if (!cleanText) return;

            this.runToken += 1;
            const token = this.runToken;
            this.queue = this.splitIntoChunks(cleanText, 180);

            this.setSpeakingState(true, id);
            this.playNextChunk(id, token);
        },

        toggle(text, id = null, onStateChange = null) {
            this.unlock();
            if (this.isSpeaking && (!id || this.activeId === id)) {
                this.stop(onStateChange);
            } else {
                this.speak(text, id, onStateChange);
            }
        },

        stop(onStateChange = null) {
            this.runToken += 1;
            this.queue = [];
            if (this.audioEl) {
                try {
                    this.audioEl.onended = null;
                    this.audioEl.onerror = null;
                    this.audioEl.pause();
                    this.audioEl.removeAttribute('src');
                } catch (e) {}
            }
            if ('speechSynthesis' in window) {
                try { window.speechSynthesis.cancel(); } catch (e) {}
            }
            if (onStateChange) this.onStateChangeCb = onStateChange;
            this.setSpeakingState(false, null);
        }
    };
    window.VoiceNarrator = VoiceNarrator;
    if ('speechSynthesis' in window && window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }

    AFRAME.registerComponent('vr-ok-button', { init() {} });
    AFRAME.registerComponent('vr-action-button', { init() {} });
    AFRAME.registerComponent('vr-return-button', { init() {} });

    const RobotTutor = {
        currentText: '',
        currentActions: [],
        isVisible: true,
        sceneEventsBound: false,
        dialogues: {
            welcome: {
                text: 'Olhe com a mira central para um dos pulmões ou o vape pod na mesa e aperte o Gatilho Lateral (Grip) para pegar.',
                actions: [{ label: 'Como usar', action: 'protocol', primary: true }, { label: 'Fechar', action: 'dismiss' }]
            },
            protocol: {
                text: '1) Olhe com a mira central e aperte Grip (lateral) para pegar. 2) Segure o Gatilho de Cima para encher ou soltar fumaça. 3) Joystick Dir. gira 360°, Botão X lê o áudio e Grip/Y devolve.',
                actions: [{ label: 'Entendi', action: 'dismiss', primary: true }]
            },
            pickup_lung: {
                text: 'Pulmão danificado pelo pod: o vapor quente leva substâncias tóxicas até o fundo do pulmão, deixando ele duro e escuro. Segure o Gatilho de Cima para ver como ele quase não infla.',
                actions: [{ label: 'Entendi', action: 'dismiss', primary: true }]
            },
            pickup_damaged: {
                text: 'Pulmão saudável: sem a fumaça tóxica do pod, ele continua rosado, macio e bem elástico. Segure o Gatilho de Cima para ver ele encher por completo.',
                actions: [{ label: 'Entendi', action: 'dismiss', primary: true }]
            },
            pickup_vape: {
                text: 'Vape pod: quando esquenta solta muita nicotina, substâncias químicas irritantes e metais pesados. Segure o Gatilho de Cima para ver a fumaça sair.',
                actions: [{ label: 'Entendi', action: 'dismiss', primary: true }]
            },
            return_lung: {
                text: 'Pulmão danificado devolvido. Por ficar endurecido pelo pod, a pessoa sente falta de ar rápida. Agora pegue o pulmão saudável para comparar!',
                actions: [{ label: 'Entendi', action: 'dismiss', primary: true }]
            },
            return_damaged: {
                text: 'Pulmão saudável devolvido. Olha a diferença de expansão comparado ao pulmão que recebeu a fumaça do pod.',
                actions: [{ label: 'Entendi', action: 'dismiss', primary: true }]
            },
            return_vape: {
                text: 'Vape pod devolvido. Toda aquela fumaça entra direto nos pulmões e provoca os danos da amostra escura.',
                actions: [{ label: 'Entendi', action: 'dismiss', primary: true }]
            },
            scan_start: {
                text: 'Analisando o que tem dentro do vapor desse pod...',
                actions: [{ label: 'Acompanhar', action: 'dismiss', primary: true }]
            },
            scan_done: {
                text: 'Resultado pronto: alta concentração de nicotina, substâncias inflamatórias e partículas de metais da resistência aquecida.',
                actions: [{ label: 'Entendi', action: 'dismiss', primary: true }]
            },
        },
        triggerPrimaryAction() {
            if (!Lab.gameStarted) {
                Lab.startVRGame();
                return;
            }
            if (!this.isVisible) {
                this.restore();
                return;
            }
            const primaryAct = this.currentActions.find((a) => a.primary) || this.currentActions[0];
            if (!primaryAct || primaryAct.action === 'dismiss') {
                this.dismiss();
            } else if (primaryAct.action === 'start_game') {
                Lab.startVRGame();
            } else {
                this.say(primaryAct.action);
            }
        },
        triggerSecondaryAction() {
            if (!Lab.gameStarted) return;
            if (this.isVisible) {
                this.dismiss();
            }
        },
        applyDialogContrast() {
            const container = document.getElementById('robot-dialog');
            const textEl = document.getElementById('robot-text');
            if (!container) return;

            container.style.background = 'transparent';
            container.style.border = 'none';
            container.style.boxShadow = 'none';
            container.style.backdropFilter = 'none';
            container.style.webkitBackdropFilter = 'none';

            const bubbleEl = (textEl && textEl.parentElement && textEl.parentElement !== container)
                ? textEl.parentElement
                : Array.from(container.children).find((el) => textEl && el.contains(textEl));

            if (bubbleEl) {
                bubbleEl.style.background = '#020617';
                bubbleEl.style.border = '2px solid #38bdf8';
                bubbleEl.style.boxShadow = '0 14px 36px rgba(0, 0, 0, 0.92)';
            }

            if (textEl) {
                textEl.style.color = '#ffffff';
                textEl.style.textShadow = '0 1px 2px rgba(0, 0, 0, 0.95)';
                textEl.style.lineHeight = '1.5';
            }

            const actionsEl = document.getElementById('robot-actions');
            if (actionsEl) {
                actionsEl.querySelectorAll('.robot-btn:not(.primary)').forEach((btn) => {
                    btn.style.background = '#1e293b';
                    btn.style.color = '#f8fafc';
                    btn.style.border = '1px solid #94a3b8';
                });
            }
        },
        init() {
            this.applyDialogContrast();
            const scene = document.querySelector('a-scene');
            if (scene && !this.sceneEventsBound) {
                scene.addEventListener('enter-vr', () => {
                    Lab.setVRModeUI(true);
                });
                scene.addEventListener('exit-vr', () => {
                    Lab.setVRModeUI(false);
                });
                this.sceneEventsBound = true;
            }
            if (Lab.isInVR()) {
                Lab.setVRModeUI(true);
            } else {
                setTimeout(() => this.say('welcome'), 900);
            }
        },
        say(key) {
            if (key === 'start_game') {
                Lab.startVRGame();
                return;
            }
            const dialog = this.dialogues[key];
            if (!dialog) return;
            this.show(dialog.text, dialog.actions || []);
        },
        show(text, actions) {
            this.currentText = text.replace(/\*\*/g, '');
            this.currentActions = actions || [];
            this.isVisible = true;
            const container = document.getElementById('robot-dialog');
            const textEl = document.getElementById('robot-text');
            const actionsEl = document.getElementById('robot-actions');
            const minimize = document.getElementById('robot-minimize');
            if (minimize) minimize.style.display = 'none';
            if (container) { container.classList.remove('hidden-dialog'); container.classList.add('visible'); }
            if (textEl) textEl.innerHTML = text.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
            if (VoiceNarrator.isSpeaking && VoiceNarrator.activeId === 'tutor') {
                VoiceNarrator.stop();
            }
            if (actionsEl) {
                actionsEl.innerHTML = '';
                this.currentActions.forEach((action) => {
                    const btn = document.createElement('button');
                    btn.className = 'robot-btn' + (action.primary ? ' primary' : '');
                    btn.textContent = action.label;
                    btn.onclick = () => {
                        if (action.action === 'dismiss') this.dismiss();
                        else if (action.action === 'start_game') Lab.startVRGame();
                        else this.say(action.action);
                    };
                    actionsEl.appendChild(btn);
                });

                const audioBtn = document.createElement('button');
                audioBtn.className = 'robot-btn';
                audioBtn.type = 'button';
                audioBtn.textContent = '🔊 Ouvir';
                audioBtn.style.background = '#0f766e';
                audioBtn.style.color = '#ffffff';
                audioBtn.style.border = '1px solid #5eead4';
                audioBtn.onclick = () => {
                    VoiceNarrator.toggle(this.currentText, 'tutor', (speaking) => {
                        audioBtn.textContent = speaking ? '⏹ Parar' : '🔊 Ouvir';
                        audioBtn.style.background = speaking ? '#991b1b' : '#0f766e';
                        audioBtn.style.borderColor = speaking ? '#fca5a5' : '#5eead4';
                    });
                };
                actionsEl.appendChild(audioBtn);
            }
            this.applyDialogContrast();
            this.showVRGuide();
            if (Lab.isInVR() && Lab.gameStarted) {
                ensureVRHudEntities();
                const bottomHudGroup = document.getElementById('vr-bottom-hud-group');
                Lab.setEntityVisible(bottomHudGroup, true);
                updateVRBottomControlsBarCanvas();
                Lab.applyUIRenderOrder();
            }
        },
        showVRGuide() {
            updateVRPillHudCanvas();
        },
        dismiss() {
            if (VoiceNarrator.isSpeaking && VoiceNarrator.activeId === 'tutor') {
                VoiceNarrator.stop();
            }
            const container = document.getElementById('robot-dialog');
            if (container) { container.classList.add('hidden-dialog'); container.classList.remove('visible'); }
            const minimize = document.getElementById('robot-minimize');
            if (minimize) minimize.style.display = 'flex';
            this.isVisible = false;
            if (Lab.isInVR()) {
                ensureVRHudEntities();
                const bottomHudGroup = document.getElementById('vr-bottom-hud-group');
                Lab.setEntityVisible(bottomHudGroup, false);
                updateVRBottomControlsBarCanvas();
            }
        },
        restore() {
            const minimize = document.getElementById('robot-minimize');
            if (minimize) minimize.style.display = 'none';
            this.say('welcome');
        }
    };
    window.RobotTutor = RobotTutor;

    AFRAME.registerComponent('quest3-controller-manager', {
        schema: {
            speed: { type: 'number', default: 1.15 },
            turnSpeed: { type: 'number', default: 0.90 }
        },
        init: function () {
            this.moveX = 0;
            this.moveY = 0;
            this.turnX = 0;
            this.smoothMoveX = 0;
            this.smoothMoveY = 0;
            this.direction = new THREE.Vector3();
            this.side = new THREE.Vector3();
            this.moveVector = new THREE.Vector3();

            this.prevButtons = {
                left: {},
                right: {}
            };
        },
        tick: function (t, dt) {
            if (!dt) return;
            const deltaSec = Math.min(dt / 1000, 0.05);

            const inVR = Lab.isInVR();
            if (Lab.lastVRState !== inVR) {
                Lab.setVRModeUI(inVR);
            }

            this.moveX = 0;
            this.moveY = 0;
            this.turnX = 0;

            const scene = this.el.sceneEl;
            const xr = scene.renderer && scene.renderer.xr;
            const session = scene.xrSession || (xr && xr.getSession ? xr.getSession() : null);

            let anyTopTriggerHeld = false;

            if (session && session.inputSources) {
                for (const source of session.inputSources) {
                    const pad = source.gamepad;
                    if (!pad) continue;

                    const hand = source.handedness === 'left' ? 'left' : 'right';
                    const prev = this.prevButtons[hand];

                    if (pad.buttons) {
                        const topTriggerDown = Boolean(pad.buttons[0] && (pad.buttons[0].pressed || pad.buttons[0].value > 0.25));
                        const btn4Down = Boolean(pad.buttons[4] && pad.buttons[4].pressed);
                        const btn5Down = Boolean(pad.buttons[5] && pad.buttons[5].pressed);

                        const topTriggerJustPressed = topTriggerDown && !prev.topTrigger;
                        const btn4JustPressed = btn4Down && !prev.btn4;
                        const btn5JustPressed = btn5Down && !prev.btn5;

                        prev.topTrigger = topTriggerDown;
                        prev.btn4 = btn4Down;
                        prev.btn5 = btn5Down;

                        if (inVR && !Lab.gameStarted) {
                            if (hand === 'left' && btn4JustPressed) {
                                VoiceNarrator.toggle(INTRO_SPEECH_TEXT, 'intro');
                                Lab.haptic(0.35, 30);
                            } else if (btn4JustPressed || topTriggerJustPressed) {
                                VoiceNarrator.stop();
                                Lab.startVRGame();
                            }
                            continue;
                        }

                        if (topTriggerDown && Lab.held) {
                            anyTopTriggerHeld = true;
                        }

                        if (hand === 'right' && btn4JustPressed) {
                            VoiceNarrator.unlock();
                            RobotTutor.triggerPrimaryAction();
                            Lab.haptic(0.4, 35);
                        }

                        if (hand === 'right' && btn5JustPressed) {
                            VoiceNarrator.unlock();
                            RobotTutor.triggerSecondaryAction();
                            Lab.haptic(0.35, 30);
                        }

                        if (hand === 'left' && btn4JustPressed) {
                            VoiceNarrator.unlock();
                            if (RobotTutor && RobotTutor.currentText) {
                                VoiceNarrator.toggle(RobotTutor.currentText, 'tutor');
                                Lab.haptic(0.4, 35);
                            }
                        }

                        if (hand === 'left' && btn5JustPressed && Lab.held) {
                            window.dropHeld();
                            Lab.haptic(0.5, 45);
                        }
                    }

                    if (pad.axes && (!inVR || Lab.gameStarted)) {
                        const ax = pad.axes.length >= 4 ? pad.axes[2] : pad.axes[0];
                        const ay = pad.axes.length >= 4 ? pad.axes[3] : pad.axes[1];

                        if (hand === 'left') {
                            if (!Lab.held) {
                                if (Math.abs(ax) > 0.22) {
                                    const normX = (Math.abs(ax) - 0.22) / 0.78;
                                    this.moveX = Math.sign(ax) * (normX * normX);
                                }
                                if (Math.abs(ay) > 0.22) {
                                    const normY = (Math.abs(ay) - 0.22) / 0.78;
                                    this.moveY = Math.sign(ay) * (normY * normY);
                                }
                            } else if (Math.abs(ax) > 0.26) {
                                const normTurn = (Math.abs(ax) - 0.26) / 0.74;
                                this.turnX = Math.sign(ax) * (normTurn * normTurn);
                            }
                        }

                        if (hand === 'right' && !Lab.held) {
                            if (Math.abs(ax) > 0.26) {
                                const normTurn = (Math.abs(ax) - 0.26) / 0.74;
                                this.turnX = Math.sign(ax) * (normTurn * normTurn);
                            }
                        }
                    }
                }
            }

            if (Lab.vrTopTriggerPressed !== anyTopTriggerHeld) {
                Lab.vrTopTriggerPressed = anyTopTriggerHeld;
                updateVRButtonsCanvas();
            }

            const lerpFactor = Math.min(1, deltaSec * 8);
            this.smoothMoveX += (this.moveX - this.smoothMoveX) * lerpFactor;
            this.smoothMoveY += (this.moveY - this.smoothMoveY) * lerpFactor;

            if (Math.abs(this.turnX) > 0.01) {
                this.el.object3D.rotation.y -= this.turnX * this.data.turnSpeed * deltaSec;
            }

            if (!Lab.held && (Math.abs(this.smoothMoveX) > 0.01 || Math.abs(this.smoothMoveY) > 0.01)) {
                const camera = document.querySelector('#main-camera');
                if (!camera) return;

                const moveStep = this.data.speed * deltaSec;
                camera.object3D.getWorldDirection(this.direction);
                this.direction.y = 0;
                this.direction.normalize();

                this.side.set(this.direction.z, 0, -this.direction.x);
                this.moveVector.set(0, 0, 0);
                this.moveVector.addScaledVector(this.direction, this.smoothMoveY * moveStep);
                this.moveVector.addScaledVector(this.side, this.smoothMoveX * moveStep);

                this.el.object3D.position.add(this.moveVector);
            }
        }
    });

    AFRAME.registerComponent('lab-kinematic-guard', {
        init() { this.cam = null; },
        tick() {
            if (!this.cam) {
                this.cam = document.getElementById('main-camera');
                if (!this.cam) return;
            }
            const rigObj = this.el.object3D;
            const camObj = this.cam.object3D;
            let headX = rigObj.position.x + camObj.position.x;
            let headZ = rigObj.position.z + camObj.position.z;

            const limitX = 5.5;
            const limitZMin = -5.0; 
            const limitZMax = 5.5;

            if (headX < -limitX) headX = -limitX;
            if (headX > limitX) headX = limitX;
            if (headZ < limitZMin) headZ = limitZMin;
            if (headZ > limitZMax) headZ = limitZMax;

            rigObj.position.x = headX - camObj.position.x;
            rigObj.position.z = headZ - camObj.position.z;
        }
    });

    AFRAME.registerComponent('lab-grabbable', {
        schema: { item: { type: 'string', default: 'sample' }, floorY: { type: 'number', default: 0.83 } },
        init() {
            this.held = false;
            this.holderEl = null;
            this.isCameraHolder = false;
            this.triggerActive = false;
            this.inflation = 0;
            this.smokeTimer = 0;
            this.smokeParticles = [];
            this.localTipOffset = null;

            this.manualRotQuat = new THREE.Quaternion();
            this.deltaRotQuat = new THREE.Quaternion();
            this.axisX = new THREE.Vector3(1, 0, 0);
            this.axisY = new THREE.Vector3(0, 1, 0);

            this.tmpPos = new THREE.Vector3();
            this.tmpQuat = new THREE.Quaternion();
            this.tmpOffset = new THREE.Vector3();
            this.grabOffsetQuat = new THREE.Quaternion();

            if (!this.el.dataset.origSaved) {
                this.el.dataset.origSaved = 'true';
                this.el.dataset.origPos = `${this.el.object3D.position.x} ${this.el.object3D.position.y} ${this.el.object3D.position.z}`;
                this.el.dataset.origQuat = `${this.el.object3D.quaternion.x} ${this.el.object3D.quaternion.y} ${this.el.object3D.quaternion.z} ${this.el.object3D.quaternion.w}`;
                this.el.dataset.origScale = `${this.el.object3D.scale.x} ${this.el.object3D.scale.y} ${this.el.object3D.scale.z}`;
            }

            const p = this.el.dataset.origPos.split(' ').map(Number);
            const q = this.el.dataset.origQuat.split(' ').map(Number);
            const s = this.el.dataset.origScale.split(' ').map(Number);
            this.initialPos = new THREE.Vector3(p[0], p[1], p[2]);
            this.initialRot = new THREE.Quaternion(q[0], q[1], q[2], q[3]);
            this.initialScale = new THREE.Vector3(s[0], s[1], s[2]);

            const setHoverOn = () => {
                if (Lab.vrGazeTarget === this.el) return;
                Lab.vrGazeTarget = this.el;
                setReticleHighlight(true);
            };

            const setHoverOff = () => {
                if (Lab.vrGazeTarget !== this.el) return;
                Lab.vrGazeTarget = null;
                setReticleHighlight(false);
            };

            const onGrabInput = (e) => {
                if (e.detail && e.detail.mouseEvent && e.detail.mouseEvent.button !== 0) return;
                if (!Lab.gameStarted) return;
                if (!this.held && !Lab.held) {
                    const cameraRig = document.querySelector('#main-camera');
                    this.grab(cameraRig);
                }
            };

            this.el.addEventListener('model-loaded', () => {
                this.computeLocalTip();
                this.optimizeMeshForQuest3();
                const gazeCursor = document.getElementById('vr-gaze-cursor');
                if (gazeCursor && gazeCursor.components && gazeCursor.components.raycaster) {
                    gazeCursor.components.raycaster.refreshObjects();
                }
            });

            if (this.el.getObject3D('mesh')) {
                this.optimizeMeshForQuest3();
            }

            let hitbox = this.el.querySelector('.grab-hitbox');
            if (!hitbox) {
                hitbox = document.createElement('a-box');
                hitbox.classList.add('grab-hitbox');
                hitbox.setAttribute('width', '0.36');
                hitbox.setAttribute('height', '0.42');
                hitbox.setAttribute('depth', '0.36');
                hitbox.setAttribute('position', '0 0.14 0');
                hitbox.setAttribute('material', 'opacity: 0; transparent: true; depthWrite: false');
                this.el.appendChild(hitbox);
            }

            hitbox.classList.add('interactable', 'gaze-target');
            hitbox.addEventListener('raycaster-intersected', setHoverOn);
            hitbox.addEventListener('raycaster-intersected-cleared', setHoverOff);
            hitbox.addEventListener('mousedown', onGrabInput);
            hitbox.addEventListener('click', onGrabInput);

            this.el.classList.add('interactable');
        },

        optimizeMeshForQuest3() {
            const mesh = this.el.getObject3D('mesh');
            if (!mesh) return;
            mesh.traverse((node) => {
                if (node.isMesh) {
                    node.raycast = function () {};
                    node.castShadow = false;
                    node.receiveShadow = false;
                }
            });
        },

        computeLocalTip() {
            const mesh = this.el.getObject3D('mesh');
            if (!mesh) return;
            const savedPos = this.el.object3D.position.clone();
            const savedQuat = this.el.object3D.quaternion.clone();
            const savedScale = this.el.object3D.scale.clone();

            this.el.object3D.position.set(0, 0, 0);
            this.el.object3D.quaternion.identity();
            this.el.object3D.scale.set(1, 1, 1);
            this.el.object3D.updateMatrixWorld(true);

            const box = new THREE.Box3().setFromObject(mesh);
            if (!box.isEmpty()) {
                this.localTipOffset = new THREE.Vector3(
                    (box.min.x + box.max.x) * 0.5,
                    box.max.y,
                    (box.min.z + box.max.z) * 0.5
                );
            }

            this.el.object3D.position.copy(savedPos);
            this.el.object3D.quaternion.copy(savedQuat);
            this.el.object3D.scale.copy(savedScale);
            this.el.object3D.updateMatrixWorld(true);
        },

        resetManualRotation() {
            this.manualRotQuat.identity();
        },

        applyRotationInput(yawDelta, pitchDelta) {
            if (Math.abs(yawDelta) > 0.0001) {
                this.deltaRotQuat.setFromAxisAngle(this.axisY, yawDelta);
                this.manualRotQuat.premultiply(this.deltaRotQuat);
            }
            if (Math.abs(pitchDelta) > 0.0001) {
                this.deltaRotQuat.setFromAxisAngle(this.axisX, pitchDelta);
                this.manualRotQuat.premultiply(this.deltaRotQuat);
            }
            this.manualRotQuat.normalize();
        },

        setTriggerActive(active) {
            this.triggerActive = Boolean(active);
        },

        grab(parentEl) {
            if (!Lab.gameStarted) return;
            const cam = document.getElementById('main-camera');
            const targetHolder = cam || parentEl;
            if (!targetHolder) return;

            if (Lab.heldEl && Lab.heldEl !== this.el) {
                const otherComp = Lab.heldEl.components['lab-grabbable'];
                if (otherComp) otherComp.resetToOriginal();
            }

            this.held = true;
            this.holderEl = targetHolder;
            this.isCameraHolder = true;
            this.triggerActive = false;
            this.manualRotQuat.identity();

            Lab.setEntityVisible(this.el, true);
            this.el.object3D.traverse((node) => {
                node.visible = true;
                if (node.isMesh && node.material) {
                    node.material.visible = true;
                }
            });

            this.grabOffsetQuat.setFromEuler(new THREE.Euler(0.12, 0, 0));

            if (this.data.item === 'vape') {
                Lab.vapeWasGrabbed = true;
            }

            Lab.held = this.data.item;
            Lab.heldEl = this.el;
            Lab.pcActionPressed = false;
            Lab.updateHud();
            Lab.haptic(0.65, 55);
            Lab.playTone('grab');

            const map = {
                pulmao: 'pickup_lung',
                danificado: 'pickup_damaged',
                vape: 'pickup_vape',
            };
            if (map[this.data.item]) {
                RobotTutor.say(map[this.data.item]);
            }
        },

        drop() {
            if (!this.held) return;
            const prevItem = this.data.item;
            this.held = false;
            this.holderEl = null;
            this.triggerActive = false;

            if (Lab.heldEl === this.el) {
                Lab.held = null;
                Lab.heldEl = null;
                Lab.pcActionPressed = false;
            }
            this.resetToOriginal();

            const returnMap = {
                pulmao: 'return_lung',
                danificado: 'return_damaged',
                vape: 'return_vape'
            };
            if (returnMap[prevItem]) {
                RobotTutor.say(returnMap[prevItem]);
            }
        },

        resetToOriginal() {
            this.held = false;
            this.holderEl = null;
            this.triggerActive = false;
            this.inflation = 0;
            this.manualRotQuat.identity();

            if (Lab.heldEl === this.el) {
                Lab.held = null;
                Lab.heldEl = null;
                Lab.pcActionPressed = false;
            }

            Lab.setEntityVisible(this.el, true);
            this.el.object3D.position.copy(this.initialPos);
            this.el.object3D.quaternion.copy(this.initialRot);
            this.el.object3D.scale.copy(this.initialScale);
            this.el.object3D.updateMatrixWorld(true);

            Lab.updateHud();
            Lab.playTone('metal');
        },

        readRightStick() {
            const scene = this.el.sceneEl;
            const xr = scene && scene.renderer && scene.renderer.xr;
            const session = (scene && scene.xrSession) || (xr && xr.getSession ? xr.getSession() : null);
            let stickX = 0;
            let stickY = 0;

            if (!session || !session.inputSources) return { stickX, stickY };

            for (const src of session.inputSources) {
                const pad = src.gamepad;
                if (!pad || !pad.axes) continue;
                if (src.handedness === 'right') {
                    const ax = pad.axes.length >= 4 ? pad.axes[2] : pad.axes[0];
                    const ay = pad.axes.length >= 4 ? pad.axes[3] : pad.axes[1];
                    if (Math.abs(ax) > 0.16) stickX = ax;
                    if (Math.abs(ay) > 0.16) stickY = ay;
                }
            }
            return { stickX, stickY };
        },

        spawnSmoke() {
            const scene = this.el.sceneEl;
            if (!scene) return;

            if (!this.localTipOffset) this.computeLocalTip();
            const localTip = this.localTipOffset ? this.localTipOffset.clone() : new THREE.Vector3(0, 1.1, 0);

            this.el.object3D.updateMatrixWorld(true);
            const tipWorldPos = this.el.object3D.localToWorld(localTip);
            const nozzleDir = new THREE.Vector3(0, 1, 0).applyQuaternion(this.el.object3D.quaternion).normalize();

            const puff = document.createElement('a-sphere');
            const radius = 0.024 + Math.random() * 0.016;
            puff.setAttribute('radius', radius.toFixed(3));
            puff.setAttribute('material', 'color: #f8fafc; opacity: 0.92; transparent: true; shader: flat');
            puff.object3D.position.set(
                tipWorldPos.x + (Math.random() - 0.5) * 0.02,
                tipWorldPos.y + (Math.random() - 0.5) * 0.02,
                tipWorldPos.z + (Math.random() - 0.5) * 0.02
            );
            scene.appendChild(puff);

            this.smokeParticles.push({
                el: puff,
                age: 0,
                maxAge: 1.35 + Math.random() * 0.4,
                vx: nozzleDir.x * 0.25 + (Math.random() - 0.5) * 0.08,
                vy: nozzleDir.y * 0.25 + 0.14 + Math.random() * 0.08,
                vz: nozzleDir.z * 0.25 + (Math.random() - 0.5) * 0.08,
            });
        },

        updateSmoke(deltaSec) {
            for (let i = this.smokeParticles.length - 1; i >= 0; i--) {
                const p = this.smokeParticles[i];
                p.age += deltaSec;
                if (p.age >= p.maxAge) {
                    if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
                    this.smokeParticles.splice(i, 1);
                    continue;
                }
                const progress = p.age / p.maxAge;
                p.el.object3D.position.x += p.vx * deltaSec;
                p.el.object3D.position.y += p.vy * deltaSec;
                p.el.object3D.position.z += p.vz * deltaSec;
                p.vy += 0.14 * deltaSec;
                const scale = 1 + progress * 3.2;
                p.el.object3D.scale.set(scale, scale, scale);
                p.el.setAttribute('material', 'opacity', (0.92 * (1 - progress)).toFixed(2));
            }
        },

        tick(t, dt) {
            if (!dt) return;
            const deltaSec = Math.min(dt / 1000, 0.05);

            if (this.smokeParticles.length > 0) {
                this.updateSmoke(deltaSec);
            }

            if (this.held) {
                const stick = this.readRightStick();

                let yawInput = stick.stickX * 2.5 * deltaSec;
                let pitchInput = stick.stickY * 2.5 * deltaSec;
                if (Lab.rotateKeys.left) yawInput -= 1.4 * deltaSec;
                if (Lab.rotateKeys.right) yawInput += 1.4 * deltaSec;
                if (Lab.rotateKeys.up) pitchInput -= 1.4 * deltaSec;
                if (Lab.rotateKeys.down) pitchInput += 1.4 * deltaSec;
                if (yawInput !== 0 || pitchInput !== 0) {
                    this.applyRotationInput(yawInput, pitchInput);
                }

                const cam = document.getElementById('main-camera') || this.holderEl;
                if (cam && cam.object3D) {
                    cam.object3D.updateMatrixWorld(true);
                    cam.object3D.getWorldPosition(this.tmpPos);
                    cam.object3D.getWorldQuaternion(this.tmpQuat);
                }

                const inVR = Lab.isInVR();
                if (inVR) {
                    if (this.data.item === 'danificado') {
                        this.tmpOffset.set(0.0, -0.16, -0.98);
                    } else if (this.data.item === 'pulmao') {
                        this.tmpOffset.set(0.0, -0.20, -0.98);
                    } else {
                        this.tmpOffset.set(0.0, 0.06, -0.82);
                    }
                } else {
                    if (this.data.item === 'danificado') {
                        this.tmpOffset.set(0.04, -0.22, -0.72);
                    } else if (this.data.item === 'pulmao') {
                        this.tmpOffset.set(0.04, -0.26, -0.72);
                    } else {
                        this.tmpOffset.set(0.04, -0.05, -0.58);
                    }
                }
                this.tmpOffset.applyQuaternion(this.tmpQuat);

                this.el.visible = true;
                this.el.object3D.visible = true;
                this.el.object3D.position.copy(this.tmpPos).add(this.tmpOffset);
                this.el.object3D.quaternion
                    .copy(this.tmpQuat)
                    .multiply(this.manualRotQuat)
                    .multiply(this.grabOffsetQuat);
                this.el.object3D.updateMatrixWorld(true);

                const isActive = this.triggerActive || Lab.vrTopTriggerPressed || Lab.vrButtonActionPressed || Lab.pcActionPressed;

                if (this.data.item === 'danificado') {
                    const speed = isActive ? 0.65 : 0.55;
                    if (isActive) {
                        this.inflation = Math.min(1, this.inflation + speed * deltaSec);
                    } else {
                        this.inflation = Math.max(0, this.inflation - speed * deltaSec);
                    }
                    const smoothBreath = 0.5 - 0.5 * Math.cos(Math.PI * this.inflation);

                    this.el.object3D.scale.set(
                        this.initialScale.x * (1 + smoothBreath * 0.45),
                        this.initialScale.y * (1 + smoothBreath * 0.34),
                        this.initialScale.z * (1 + smoothBreath * 0.45)
                    );
                } else if (this.data.item === 'pulmao') {
                    const target = isActive ? 1 : 0;
                    const rate = isActive ? 0.65 : 1.4;
                    this.inflation += (target - this.inflation) * Math.min(1, rate * deltaSec * 2.2);
                    const strain = isActive && this.inflation > 0.2 ? Math.sin(t * 0.05) * 0.018 : 0;
                    const factor = 1 + this.inflation * 0.09 + strain;
                    this.el.object3D.scale.set(
                        this.initialScale.x * factor,
                        this.initialScale.y * (1 + this.inflation * 0.07 + strain),
                        this.initialScale.z * factor
                    );
                    if (isActive && Math.random() < 0.2) Lab.haptic(0.3, 25);
                } else if (this.data.item === 'vape') {
                    if (isActive) {
                        this.smokeTimer += deltaSec;
                        if (this.smokeTimer >= 0.035) {
                            this.smokeTimer = 0;
                            this.spawnSmoke();
                            Lab.haptic(0.25, 20);
                            if (Math.random() < 0.25) Lab.playTone('vape');
                        }
                    }
                }
            } else if (this.inflation > 0.001) {
                this.inflation = Math.max(0, this.inflation - deltaSec * 0.65);
                if (this.data.item === 'danificado') {
                    const smoothBreath = 0.5 - 0.5 * Math.cos(Math.PI * this.inflation);
                    this.el.object3D.scale.set(
                        this.initialScale.x * (1 + smoothBreath * 0.45),
                        this.initialScale.y * (1 + smoothBreath * 0.34),
                        this.initialScale.z * (1 + smoothBreath * 0.45)
                    );
                } else {
                    const factor = 1 + this.inflation * 0.09;
                    this.el.object3D.scale.set(
                        this.initialScale.x * factor,
                        this.initialScale.y * (1 + this.inflation * 0.07),
                        this.initialScale.z * factor
                    );
                }
            }
        }
    });

    AFRAME.registerComponent('pc-mouse-grabber', {
        init() {
            this.el.addEventListener('mousedown', (e) => {
                if (e.detail && e.detail.mouseEvent && e.detail.mouseEvent.button !== 0) return;
                if (!Lab.gameStarted) return;
                const comp = this.el.components['lab-grabbable'];
                if (comp && !comp.held && !Lab.held) {
                    const cameraRig = document.querySelector('#main-camera');
                    comp.grab(cameraRig);
                }
            });
        }
    });

    AFRAME.registerComponent('scan-zone', {
        init() {
            this.vapeEl = null;
            this.vapePosition = new THREE.Vector3();
            this.zonePosition = new THREE.Vector3();
        },
        tick() {
            if (!Lab.vapeWasGrabbed || Lab.scanComplete || Lab.scanning) return;
            if (!this.vapeEl) this.vapeEl = document.getElementById('vape-pod');
            if (!this.vapeEl) return;
            const grab = this.vapeEl.components['lab-grabbable'];
            if (grab && grab.held) return;
            this.vapeEl.object3D.getWorldPosition(this.vapePosition);
            this.el.object3D.getWorldPosition(this.zonePosition);
            if (this.vapePosition.distanceTo(this.zonePosition) < 0.45) Lab.beginScan();
        }
    });

    window.dropHeld = function dropHeld() {
        const previousItem = Lab.held;

        ['pulmao-model', 'pulmao-danificado', 'vape-pod'].forEach((id) => {
            const el = document.getElementById(id);
            const g = el && el.components['lab-grabbable'];
            if (g) g.resetToOriginal();
        });

        Lab.held = null;
        Lab.heldEl = null;
        Lab.pcActionPressed = false;
        Lab.vrTopTriggerPressed = false;
        Lab.vrButtonActionPressed = false;
        Lab.rotateKeys = { up: false, down: false, left: false, right: false };

        if (window.RobotTutor && Lab.gameStarted) {
            const returnDialogMap = {
                pulmao: 'return_lung',
                danificado: 'return_damaged',
                vape: 'return_vape'
            };
            if (previousItem && returnDialogMap[previousItem]) {
                RobotTutor.say(returnDialogMap[previousItem]);
            } else {
                RobotTutor.say('welcome');
            }
        }

        Lab.updateHud();
    };
    window.returnHeld = window.dropHeld;

    window.addEventListener('DOMContentLoaded', () => {
        const fill = document.getElementById('progress-fill');
        const loadingStatus = document.getElementById('loading-status');
        const scene = document.getElementById('main-scene') || document.querySelector('a-scene');
        const assets = scene && scene.querySelector('a-assets');
        const assetItems = assets ? Array.from(assets.querySelectorAll('a-asset-item')) : [];
        const failedAssets = [];
        let settledAssets = 0;
        let finished = false;

        if (scene) {
            scene.addEventListener('enter-vr', () => Lab.setVRModeUI(true));
            scene.addEventListener('exit-vr', () => Lab.setVRModeUI(false));
        }

        const finishLoading = () => {
            if (finished) return;
            finished = true;
            if (fill) fill.style.width = '100%';
            if (settledAssets < assetItems.length) {
                failedAssets.push(`${assetItems.length - settledAssets} modelo(s) demoraram além do limite`);
            }
            try {
                ensureVRHudEntities();
                generateMedicalScreens();
                updateVRWelcomeModalCanvas();
                updateVRTopStatusBarCanvas('LAB NOMINAL');
                updateVRPillHudCanvas();
                updateVRButtonsCanvas(true);
                updateVRBottomControlsBarCanvas();
                Lab.configureComfortCamera();
                RobotTutor.init();
                Lab.setVRModeUI(Lab.isInVR());
                if (!Lab.isInVR()) {
                    ensureDesktopIntroOverlay();
                }
            } catch (err) {
                console.error('Erro ao inicializar interface:', err);
            }
            if (loadingStatus) {
                loadingStatus.textContent = failedAssets.length
                    ? `Atenção: ${failedAssets.length} arquivo(s) não carregaram. Confira os caminhos e o HTTPS.`
                    : 'Laboratório pronto';
            }
            const status = document.getElementById('system-status');
            if (failedAssets.length && status) {
                status.classList.add('warn');
                status.textContent = 'ERRO AO CARREGAR MODELO';
                console.error('Falha ao carregar assets:', failedAssets);
            }
            setTimeout(() => {
                const loader = document.getElementById('loading-screen');
                if (loader) {
                    loader.classList.add('loaded');
                    loader.style.display = 'none';
                }
            }, 350);
        };

        const settleAsset = (item, failed = false) => {
            if (item.dataset.loadSettled) return;
            item.dataset.loadSettled = 'true';
            settledAssets += 1;
            if (failed) failedAssets.push(item.getAttribute('src') || 'modelo sem caminho');
            if (fill) fill.style.width = `${Math.min(95, (settledAssets / Math.max(assetItems.length, 1)) * 95)}%`;
            if (loadingStatus) loadingStatus.textContent = `Carregando modelos (${settledAssets}/${assetItems.length})…`;

            if (settledAssets >= assetItems.length) {
                setTimeout(finishLoading, 150);
            }
        };

        assetItems.forEach((item) => {
            if (item.hasLoaded) {
                settleAsset(item);
                return;
            }
            item.addEventListener('loaded', () => settleAsset(item), { once: true });
            item.addEventListener('error', () => settleAsset(item, true), { once: true });
        });

        if (assetItems.length === 0) {
            finishLoading();
        }

        if (scene) {
            scene.addEventListener('loaded', finishLoading, { once: true });
            if (scene.hasLoaded) finishLoading();
        }

        // Timeout de segurança: nunca deixa a tela presa no carregamento
        setTimeout(finishLoading, 4000);

        window.addEventListener('keydown', (e) => {
            if (!Lab.introDismissed && !Lab.isInVR() && (e.key === 'Enter' || e.code === 'Space')) {
                e.preventDefault();
                Lab.dismissIntro();
                return;
            }
            if (e.key === 'e' || e.key === 'E') window.dropHeld();
            if ((e.key === 'r' || e.key === 'R') && Lab.heldEl) {
                const g = Lab.heldEl.components['lab-grabbable'];
                if (g) g.resetManualRotation();
            }
            if ((e.code === 'Space' || e.key === 'f' || e.key === 'F') && Lab.held) {
                e.preventDefault();
                window.setHoldAction(true);
            }
            if (Lab.held) {
                if (e.key === 'ArrowLeft') { e.preventDefault(); Lab.rotateKeys.left = true; }
                if (e.key === 'ArrowRight') { e.preventDefault(); Lab.rotateKeys.right = true; }
                if (e.key === 'ArrowUp') { e.preventDefault(); Lab.rotateKeys.up = true; }
                if (e.key === 'ArrowDown') { e.preventDefault(); Lab.rotateKeys.down = true; }
            }
        });

        window.addEventListener('keyup', (e) => {
            if (e.code === 'Space' || e.key === 'f' || e.key === 'F') {
                window.setHoldAction(false);
            }
            if (e.key === 'ArrowLeft') Lab.rotateKeys.left = false;
            if (e.key === 'ArrowRight') Lab.rotateKeys.right = false;
            if (e.key === 'ArrowUp') Lab.rotateKeys.up = false;
            if (e.key === 'ArrowDown') Lab.rotateKeys.down = false;
        });

        window.addEventListener('mousedown', (e) => {
            VoiceNarrator.unlock();
            if (e.button === 2 && Lab.held) window.setHoldAction(true);
            if (Lab.held && (e.button === 1 || (e.button === 0 && e.shiftKey))) {
                e.preventDefault();
                Lab.isRotatingWithMouse = true;
                Lab.lastMouseX = e.clientX;
                Lab.lastMouseY = e.clientY;
            }
        });

        window.addEventListener('mousemove', (e) => {
            if (!Lab.isRotatingWithMouse || !Lab.heldEl) return;
            const dx = e.clientX - Lab.lastMouseX;
            const dy = e.clientY - Lab.lastMouseY;
            Lab.lastMouseX = e.clientX;
            Lab.lastMouseY = e.clientY;

            const g = Lab.heldEl.components['lab-grabbable'];
            if (g) g.applyRotationInput(dx * 0.008, dy * 0.008);
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button === 2) window.setHoldAction(false);
            if (e.button === 1 || e.button === 0) Lab.isRotatingWithMouse = false;
        });

        window.addEventListener('contextmenu', (e) => {
            if (Lab.held) e.preventDefault();
        });
    });
})();