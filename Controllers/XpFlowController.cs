using Base.Enums;
using Base.Models;
using BaseApi.Attributes;
using BaseFlow.Services;
using BaseWeb.Controllers;
using Microsoft.AspNetCore.Mvc;

//基本流程設定
namespace DemoAdm.Controllers
{
    //[XgProgAuth]
    public class XpFlowController : BaseCrudCtrl
    {
        [HttpPost]
        [XgProgAuth(CrudEnum.Read)]
        public async Task<ActionResult> Read()
        {
            return await new XgFlowRead().ReadA(this);
        }

        [HttpPost]
        [XgProgAuth(CrudEnum.Read)]
        public async Task<ContentResult> GetPage(DtDto dt)
        {
            return JsonToCnt(await new XgFlowRead().GetPageA(Ctrl, dt));
        }

        public override XgFlowEdit EditSvc()
        {
            return new XgFlowEdit(Ctrl);
        }

        /*
        [HttpPost]
        public async Task<ContentResult> GetUpdJson(string key)
        {
            return JsonToCnt(await EditSvc().GetUpdJsonA(key));
        }

        [HttpPost]
        public async Task<ContentResult> GetViewJson(string key)
        {
            return JsonToCnt(await EditSvc().GetViewJsonA(key));
        }

        [HttpPost]
        public async Task<JsonResult> Create(string json)
        {
            return Json(await EditSvc().CreateA(_Str.ToJson(json)!));
        }

        [HttpPost]
        public async Task<JsonResult> Update(string key, string json)
        {
            return Json(await EditSvc().UpdateA(key, _Str.ToJson(json)!));
        }

        [HttpPost]
        public async Task<JsonResult> Delete(string key)
        {
            return Json(await EditSvc().DeleteA(key));
        }
        */

        /// <summary>
        /// test flow
        /// </summary>
        /// <param name="code">flow.Code</param>
        /// <param name="data">flow data in json string</param>
        /// <returns></returns>
        /*
        [HttpPost]
        public async Task<string> SaveTest(string code, string type, string data)
        {
            return await new TestFlowService().StartFlow(code, type, data);
        }
        */
    } //class
}